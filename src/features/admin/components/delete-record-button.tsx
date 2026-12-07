"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";
import { adminApiClient } from "@/lib/admin-api-client";

/** Trash icon with a confirmation popup. The server decides whether the record may be removed. */
export function DeleteRecordButton({
  path,
  name,
  note,
  client = adminApiClient,
  onDeleted,
}: {
  path: string;
  /** What is being deleted, e.g. "the consultation from Ravi". */
  name: string;
  note?: string;
  client?: AxiosInstance;
  onDeleted?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();

  const onConfirm = async () => {
    setBusy(true);
    try {
      await client.delete(path);
      toast.success("Deleted");
      setOpen(false);
      await queryClient.invalidateQueries();
      onDeleted?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${name}`} title="Delete" onClick={() => setOpen(true)}>
        <Trash2 />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this record?</DialogTitle>
            <DialogDescription>
              This permanently deletes {name}. {note} This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={onConfirm} disabled={busy}>
              {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
