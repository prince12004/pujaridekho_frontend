"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";
import { useCreateStoreCategory, useDeleteStoreCategory, useStoreCategories } from "@/features/admin/api/use-store";

export default function StoreCategoriesPage() {
  const { data, isLoading } = useStoreCategories();
  const createMutation = useCreateStoreCategory();
  const deleteMutation = useDeleteStoreCategory();
  const [name, setName] = useState("");

  const add = async () => {
    if (!name.trim()) return;
    try {
      await createMutation.mutateAsync(name.trim());
      setName("");
      toast.success("Category added");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (id: string, label: string) => {
    if (!confirm(`Delete the category "${label}"?`)) return;
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Category deleted");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <AdminPageHeader title="Store Categories" description="Groups shown to pandits in the store. A category with products in it cannot be deleted." />
      <div className="mb-4 flex max-w-sm gap-2">
        <Input placeholder="New category, e.g. Books" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
        <Button onClick={add} disabled={createMutation.isPending}>
          <Plus /> Add
        </Button>
      </div>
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
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      No categories yet. They are also created when you add a product.
                    </TableCell>
                  </TableRow>
                )}
                {data?.map((c, index) => (
                  <TableRow key={c.id}>
                    <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon-sm" onClick={() => remove(c.id, c.name)} aria-label={`Delete ${c.name}`}>
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
