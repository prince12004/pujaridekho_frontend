"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPagination, serialNumber } from "@/features/admin/components/admin-pagination";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { SingleImageUpload } from "@/features/admin/components/single-image-upload";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";
import {
  useCreateStoreProduct,
  useRemoveStoreProduct,
  useStoreCategories,
  useStoreProducts,
  useUpdateStoreProduct,
  type StoreProduct,
} from "@/features/admin/api/use-store";

const emptyForm = { name: "", category: "", price: "", mrp: "", unit: "", stock: "", inStock: true, description: "", image: "" };
type Form = typeof emptyForm;

function toForm(p: StoreProduct): Form {
  return {
    name: p.name,
    category: p.category,
    price: String(p.price),
    mrp: String(p.mrp),
    unit: p.unit,
    stock: p.stock_qty == null ? "" : String(p.stock_qty),
    // in_stock also turns false when stock hits 0; only a deliberate "unavailable" should show as unticked.
    inStock: !(p.in_stock === false && p.stock_qty !== 0),
    description: p.description,
    image: p.image_url,
  };
}

export default function StoreProductsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useStoreProducts({ search: search || undefined, page });
  const { data: categories } = useStoreCategories();
  const createMutation = useCreateStoreProduct();
  const updateMutation = useUpdateStoreProduct();
  const removeMutation = useRemoveStoreProduct();

  const [editing, setEditing] = useState<StoreProduct | "new" | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  const open = (p: StoreProduct | "new") => {
    setForm(p === "new" ? emptyForm : toForm(p));
    setEditing(p);
  };

  const save = async () => {
    const price = Number(form.price);
    const mrp = form.mrp.trim() === "" ? undefined : Number(form.mrp);
    if (!form.name.trim() || !form.category.trim()) return toast.error("Name and category are required");
    if (!Number.isFinite(price) || price < 0) return toast.error("Enter a valid selling price");
    if (mrp !== undefined && (!Number.isFinite(mrp) || mrp < price)) return toast.error("MRP cannot be lower than the selling price");
    const stock = form.stock.trim() === "" ? null : Number(form.stock);
    if (stock !== null && (!Number.isInteger(stock) || stock < 0)) return toast.error("Stock must be a whole number, or empty if you don't track it");
    const input = {
      name: form.name.trim(),
      category: form.category.trim(),
      price,
      mrp,
      unit: form.unit.trim(),
      stock_qty: stock,
      in_stock: form.inStock,
      description: form.description.trim(),
      image_url: form.image,
    };
    try {
      if (editing === "new") await createMutation.mutateAsync(input);
      else if (editing) await updateMutation.mutateAsync({ id: editing.id, input });
      toast.success(editing === "new" ? "Product added" : "Product updated");
      setEditing(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onRemove = async (p: StoreProduct) => {
    if (!confirm(`Remove "${p.name}" from the store? Past orders keep it.`)) return;
    try {
      await removeMutation.mutateAsync(p.id);
      toast.success("Removed from the store");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const busy = createMutation.isPending || updateMutation.isPending;

  return (
    <div>
      <AdminPageHeader
        title="Store Products"
        description="Products pandits can buy in the app, for pickup at a partner shop."
        actions={
          <Button onClick={() => open("new")}>
            <Plus /> Add Product
          </Button>
        }
      />

      <div className="mb-4 max-w-sm">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            className="pl-8"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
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
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.data.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground">
                        No products yet. Add the first one.
                      </TableCell>
                    </TableRow>
                  )}
                  {data?.data.map((p, index) => (
                    <TableRow key={p.id} className={p.is_active ? "" : "opacity-50"}>
                      <TableCell className="text-muted-foreground">{serialNumber(page, index, 20)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {p.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.image_url} alt="" className="size-10 rounded-md border object-cover" />
                          ) : (
                            <div className="size-10 rounded-md border bg-muted" />
                          )}
                          <div>
                            <div className="font-medium">{p.name}</div>
                            {p.unit && <div className="text-xs text-muted-foreground">{p.unit}</div>}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{p.category}</TableCell>
                      <TableCell>
                        ₹{p.price.toLocaleString("en-IN")}
                        {p.mrp > p.price && <span className="ml-1.5 text-xs text-muted-foreground line-through">₹{p.mrp.toLocaleString("en-IN")}</span>}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{p.stock_qty == null ? "Not tracked" : p.stock_qty}</TableCell>
                      <TableCell>
                        {!p.is_active ? <Badge variant="outline">Removed</Badge> : p.in_stock ? <Badge>In stock</Badge> : <Badge variant="destructive">Out of stock</Badge>}
                      </TableCell>
                      <TableCell className="text-right">
                        {p.is_active && (
                          <>
                            <Button variant="ghost" size="icon-sm" onClick={() => open(p)} aria-label={`Edit ${p.name}`}>
                              <Pencil />
                            </Button>
                            <Button variant="ghost" size="icon-sm" onClick={() => onRemove(p)} aria-label={`Remove ${p.name}`}>
                              <Trash2 />
                            </Button>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <AdminPagination page={page} totalPages={data?.total_pages ?? 1} total={data?.data.length ?? 0} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Add product" : "Edit product"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => set({ name: e.target.value })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Category</Label>
                <Input list="store-categories" value={form.category} onChange={(e) => set({ category: e.target.value })} placeholder="Pick or type a new one" />
                <datalist id="store-categories">
                  {categories?.map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
              </div>
              <div className="grid gap-1.5">
                <Label>Unit</Label>
                <Input value={form.unit} onChange={(e) => set({ unit: e.target.value })} placeholder="e.g. 500 g, per kit" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label>Selling price (₹)</Label>
                <Input type="number" min={0} value={form.price} onChange={(e) => set({ price: e.target.value })} />
              </div>
              <div className="grid gap-1.5">
                <Label>MRP (₹)</Label>
                <Input type="number" min={0} value={form.mrp} onChange={(e) => set({ mrp: e.target.value })} placeholder="Same as price" />
              </div>
              <div className="grid gap-1.5">
                <Label>Stock</Label>
                <Input type="number" min={0} value={form.stock} onChange={(e) => set({ stock: e.target.value })} placeholder="Empty = not tracked" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.inStock} onChange={(e) => set({ inStock: e.target.checked })} />
              Available to buy
            </label>
            <div className="grid gap-1.5">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => set({ description: e.target.value })} rows={4} />
            </div>
            <div className="grid gap-1.5">
              <Label>Image</Label>
              <SingleImageUpload value={form.image} onChange={(url) => set({ image: url })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
