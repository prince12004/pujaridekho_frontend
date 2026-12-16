"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Copy, KeyRound, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";
import { useCreateStoreShop, useRotateStoreShopKey, useSetStoreShopActive, useStoreShops } from "@/features/admin/api/use-store";

export default function StoreShopsPage() {
  const { data, isLoading } = useStoreShops();
  const createMutation = useCreateStoreShop();
  const rotateMutation = useRotateStoreShopKey();
  const activeMutation = useSetStoreShopActive();
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  // The key is only ever returned once, right after it is created.
  const [shown, setShown] = useState<{ name: string; api_key: string } | null>(null);

  const add = async () => {
    if (!name.trim()) return;
    try {
      setShown(await createMutation.mutateAsync(name.trim()));
      setName("");
      setAdding(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const rotate = async (id: string, label: string) => {
    if (!confirm(`Create a new key for "${label}"? The old key stops working straight away.`)) return;
    try {
      setShown(await rotateMutation.mutateAsync(id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggle = async (id: string, is_active: boolean) => {
    try {
      await activeMutation.mutateAsync({ id, is_active });
      toast.success(is_active ? "Shop enabled" : "Shop disabled");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Partner Shops"
        description="Shops that hand over pandit orders. Each shop gets its own key to enter pickup codes."
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus /> Add Shop
          </Button>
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
                  <TableHead>Shop</TableHead>
                  <TableHead>Key</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No partner shops yet.
                    </TableCell>
                  </TableRow>
                )}
                {data?.map((s, index) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{s.key_preview}</TableCell>
                    <TableCell>{s.is_active ? <Badge>Active</Badge> : <Badge variant="outline">Disabled</Badge>}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => rotate(s.id, s.name)}>
                          <KeyRound /> New key
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => toggle(s.id, !s.is_active)}>
                          {s.is_active ? "Disable" : "Enable"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add partner shop</DialogTitle>
          </DialogHeader>
          <Input placeholder="Shop name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button onClick={add} disabled={createMutation.isPending}>
              {createMutation.isPending && <Loader2 className="animate-spin" />} Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={shown !== null} onOpenChange={(o) => !o && setShown(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Key for {shown?.name}</DialogTitle>
            <DialogDescription>Copy this key now and give it to the shop. It is not shown again; if it is lost, create a new key.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <Input readOnly value={shown?.api_key ?? ""} className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
            <Button
              variant="outline"
              onClick={async () => {
                await navigator.clipboard.writeText(shown?.api_key ?? "");
                toast.success("Copied");
              }}
            >
              <Copy /> Copy
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setShown(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
