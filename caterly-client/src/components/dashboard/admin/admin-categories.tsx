"use client";

/**
 * Admin category management: list every category with its package
 * count, create new ones, rename / edit descriptions, and delete
 * unused ones (the backend answers 409 with the package count while a
 * category is still in use - shown here as a toast error).
 *
 * Categories come from the public GET /api/categories; mutations go to
 * /api/admin/categories (admin-only). The create/edit form is a
 * mount-only dialog so it always initialises from the target row.
 */
import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useAsync } from "@/hooks/use-admin";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/lib/admin-api";
import { fetchCategories, type Category } from "@/lib/packages-api";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const MAX_NAME = 50;
const MAX_DESCRIPTION = 200;

export function AdminCategoriesSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading categories">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-72" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
      <span className="sr-only">Loading categories</span>
    </div>
  );
}

/** Mount-only create/edit dialog for one category. */
function CategoryDialog({
  mode,
  category,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  category: Category | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(mode === "edit" && category ? category.name : "");
  const [description, setDescription] = useState(
    mode === "edit" && category ? category.description : ""
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const closeDialog = (open: boolean) => {
    if (!open || busy) onClose();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;

    // Client-side mirror of the backend rules (server still validates).
    const problems: string[] = [];
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > MAX_NAME) {
      problems.push(`Name must be between 2 and ${MAX_NAME} characters.`);
    }
    if (description.trim().length > MAX_DESCRIPTION) {
      problems.push(`Description must be at most ${MAX_DESCRIPTION} characters.`);
    }
    if (problems.length > 0) {
      setErrors(problems);
      return;
    }

    setErrors([]);
    setBusy(true);
    try {
      if (mode === "create") {
        await createCategory({ name: trimmed, description: description.trim() });
        toast.add({
          type: "success",
          title: "Category created",
          description: `${trimmed} is now available in package forms.`,
        });
      } else if (category) {
        await updateCategory(category.id, { name: trimmed, description: description.trim() });
        toast.add({
          type: "success",
          title: "Category updated",
          description: `${trimmed} has been saved (the slug stays unchanged).`,
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.add({
        type: "error",
        title: mode === "create" ? "Couldn't create category" : "Couldn't save category",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={closeDialog}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "New category" : "Edit category"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Categories organise the package catalogue and appear in the package forms."
              : "Rename the category or update its description. The slug never changes, so existing packages keep working."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4">
          {errors.length > 0 ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
            >
              <ul className="list-inside list-disc space-y-0.5">
                {errors.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="cat-name">Name</Label>
            <Input
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Engagement Parties"
              maxLength={MAX_NAME}
              required
            />
            <p className="text-xs text-muted-foreground">{name.trim().length}/{MAX_NAME}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cat-description">Description (optional)</Label>
            <Textarea
              id="cat-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={MAX_DESCRIPTION}
              placeholder="Short line shown to customers browsing categories."
            />
            <p className="text-xs text-muted-foreground">
              {description.trim().length}/{MAX_DESCRIPTION}
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={() => onClose()}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : mode === "create" ? "Create category" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminCategories() {
  // Reuse the shared async loader over the public categories endpoint.
  const { data: categories, loading, error, reload } = useAsync<Category[]>(
    () => fetchCategories(),
    []
  );

  const [dialog, setDialog] = useState<{
    mode: "create" | "edit";
    category: Category | null;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const list = useMemo(() => categories ?? [], [categories]);

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteCategory(deleteTarget.id);
      toast.add({
        type: "success",
        title: "Category deleted",
        description: `${deleteTarget.name} has been removed.`,
      });
      setDeleteTarget(null);
      reload();
    } catch (err) {
      // 409 = category still used by packages; the server message
      // includes the package count.
      toast.add({
        type: "error",
        title: "Couldn't delete category",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <AdminCategoriesSkeleton />;

  if (error) {
    return (
      <ErrorState title="Couldn't load categories" message={error} onRetry={reload} />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
            Categories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {list.length} categor{list.length === 1 ? "y" : "ies"} · categories in use by
            packages cannot be deleted
          </p>
        </div>
        <Button onClick={() => setDialog({ mode: "create", category: null })}>
          <Plus className="mr-1.5 size-4" aria-hidden />
          New category
        </Button>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="No categories yet"
          message="Create the first category to start organising the package catalogue."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((category) => (
            <div
              key={category.id}
              className="flex flex-col rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-heading">
                    {category.name}
                  </h2>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                    /{category.slug}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand">
                  {category.packageCount} package{category.packageCount === 1 ? "" : "s"}
                </span>
              </div>

              <p className="mt-3 flex-1 text-sm text-muted-foreground">
                {category.description || "No description yet."}
              </p>

              <div className="mt-4 flex items-center justify-end gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDialog({ mode: "edit", category })}
                  aria-label={`Edit ${category.name}`}
                >
                  <Pencil className="mr-1 size-3.5" aria-hidden />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteTarget(category)}
                  aria-label={`Delete ${category.name}`}
                >
                  <Trash2 className="mr-1 size-3.5" aria-hidden />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / edit dialog (mount-only) */}
      {dialog ? (
        <CategoryDialog
          key={dialog.mode === "edit" ? dialog.category?.id : "create"}
          mode={dialog.mode}
          category={dialog.category}
          onClose={() => setDialog(null)}
          onSaved={reload}
        />
      ) : null}

      {/* Delete confirmation (409 guard surfaces as a toast) */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this category?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? deleteTarget.packageCount > 0
                  ? `${deleteTarget.name} is used by ${deleteTarget.packageCount} package${
                      deleteTarget.packageCount === 1 ? "" : "s"
                    } and can't be deleted until they are removed or moved.`
                  : `${deleteTarget.name} will be removed from the package forms.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleting || (deleteTarget?.packageCount ?? 0) > 0}
              onClick={handleDelete}
            >
              {deleting ? "Deleting…" : "Yes, delete it"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
