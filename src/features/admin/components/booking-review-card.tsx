"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAddBookingReview, useBookingReviews, type ReviewTarget } from "@/features/admin/api/use-reviews";
import { useAdminAuth } from "@/features/admin/auth/admin-auth-context";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";

const keyOf = (t: { entityType: string; entityId: string }) => `${t.entityType}:${t.entityId}`;
const kindLabel: Record<ReviewTarget["entityType"], string> = { pooja: "Puja", festival: "Festival", pandit: "Pandit" };

export function BookingReviewCard({ bookingId }: { bookingId: string }) {
  const { hasPermission } = useAdminAuth();
  const allowed = hasPermission("reviews:manage");
  const { data, isLoading, isError } = useBookingReviews(bookingId, allowed);
  const add = useAddBookingReview(bookingId);
  const [selected, setSelected] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [publish, setPublish] = useState(true);

  if (!allowed) return null;

  const reviewed = new Set(data?.reviews.map(keyOf));
  const open = data?.targets.filter((t) => !reviewed.has(keyOf(t))) ?? [];
  const target = open.find((t) => keyOf(t) === selected) ?? open[0];

  async function onSubmit() {
    if (!target) return;
    try {
      await add.mutateAsync({
        entityType: target.entityType,
        entityId: target.entityId,
        rating,
        comment: comment.trim(),
        status: publish ? "approved" : "pending",
      });
      toast.success("Review added");
      setRating(0);
      setComment("");
      setSelected("");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Review</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {isLoading && <p className="text-muted-foreground">Loading…</p>}
        {isError && <p className="text-destructive">Could not load reviews.</p>}

        {data?.reviews.map((review) => (
          <div key={review._id} className="space-y-1 rounded-lg border border-border p-2">
            <p className="flex flex-wrap items-center gap-2 font-medium">
              <span className="flex items-center gap-1">
                <Star className="size-3.5 fill-brand-gold text-brand-gold" /> {review.rating}
              </span>
              {data.targets.find((t) => keyOf(t) === keyOf(review))?.label ?? review.entityType}
              <Badge variant="outline">{review.status}</Badge>
              {review.source === "admin" && <Badge variant="secondary">Added by admin</Badge>}
            </p>
            <p className="whitespace-pre-wrap text-muted-foreground">{review.comment}</p>
          </div>
        ))}

        {data && !data.canAdd && <p className="text-muted-foreground">A review can be added after the puja is completed.</p>}
        {data?.canAdd && data.targets.length === 0 && (
          <p className="text-muted-foreground">Nothing to review: assign a pandit or a listed puja first.</p>
        )}

        {data?.canAdd && target && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">Enter only feedback this customer actually gave. It shows under their name.</p>
            <div className="space-y-1">
              <Label htmlFor="review-for">Review for</Label>
              <select
                id="review-for"
                value={keyOf(target)}
                onChange={(e) => setSelected(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none"
              >
                {open.map((t) => (
                  <option key={keyOf(t)} value={keyOf(t)}>
                    {kindLabel[t.entityType]}: {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-1" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((value) => (
                <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} star`} onClick={() => setRating(value)}>
                  <Star className={`size-6 ${value <= rating ? "fill-brand-gold text-brand-gold" : "text-muted-foreground"}`} />
                </button>
              ))}
            </div>
            <Textarea aria-label="Review" placeholder="What did the customer say?" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
              Show on the website now
            </label>
            <Button size="sm" disabled={!rating || !comment.trim() || add.isPending} onClick={onSubmit}>
              {add.isPending && <Loader2 className="animate-spin" />}
              Add review
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
