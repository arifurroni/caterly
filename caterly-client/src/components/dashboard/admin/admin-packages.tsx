"use client";

/**
 * Admin package management: view EVERY package (incl. drafts and other
 * managers' packages), filter by status/category, search by name, and
 * edit or delete through the existing /api/packages endpoints (the
 * backend allows owner OR admin - no duplicate endpoints here).
 *
 * Filtering is server-side (?search=&category=&status= via
 * GET /api/admin/packages); the create/edit form is the shared
 * PackageFormDialog, mounted only while open.
 */
import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useAdminPackages, useDebounced } from "@/hooks/use-admin";
import { deleteManagerPackage } from "@/lib/manager-api";
import {
  CATEGORY_LABELS,
  defaultCategoryOptions,
  fetchCategories,
  type CateringPackage,
  type Category,
} from "@/lib/packages-api";
import { formatMoney } from "@/lib/booking-utils";
import PackageFormDialog from "@/components/dashboard/package-form-dialog";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminPackage } from "@/lib/admin-api";

type StatusFilter = "all" | "published" | "draft";
const STATUS_FILTERS: StatusFilter[] = ["all", "published", "draft"];

export function AdminPackagesSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading packages">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-72 rounded-2xl" />
      <span className="sr-only">Loading packages</span>
    </div>
  );
}

export default function AdminPackages() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [category, setCategory] = useState("");

  // Category options for the filter (public endpoint, seeded defaults).
  const [categories, setCategories] = useState<Category[]>(defaultCategoryOptions);

  const { data: packages, loading, error, reload } = useAdminPackages({
    search: debouncedSearch.trim() || undefined,
    category: category || undefined,
    status: status === "all" ? undefined : status,
  });

  // Load the live category list once (async callback only - no setState
  // in the effect body itself).
  useEffect(() => {
    let cancelled = false;
    fetchCategories().then((list) => {
      if (!cancelled && list.length > 0) setCategories(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const [dialog, setDialog] = useState<{
    mode: "create" | "edit";
    pkg: CateringPackage | null;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminPackage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const list = useMemo(() => packages ?? [], [packages]);

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      // Same endpoint the manager dashboard uses - admin is allowed.
      await deleteManagerPackage(deleteTarget._id);
      toast.add({
        type: "success",
        title: "Package deleted",
        description: `${deleteTarget.name} has been removed from the catalogue.`,
      });
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.add({
        type: "error",
        title: "Couldn't delete package",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <AdminPackagesSkeleton />;

  if (error) {
    return (
      <ErrorState title="Couldn't load packages" message={error} onRetry={reload} />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
            All packages
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {list.length} package{list.length === 1 ? "" : "s"} matching the current
            filters · drafts included
          </p>
        </div>
        <Button onClick={() => setDialog({ mode: "create", pkg: null })}>
          <Plus className="mr-1.5 size-4" aria-hidden />
          New package
        </Button>
      </div>

      {/* --- filters (server-side) --- */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search packages by name…"
            aria-label="Search packages"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            className="w-44"
            value={category}
            aria-label="Filter by category"
            onChange={(e) => setCategory(e.target.value)}
          >
            <NativeSelectOption value="">All categories</NativeSelectOption>
            {categories.map((c) => (
              <NativeSelectOption key={c.slug} value={c.slug}>
                {c.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {STATUS_FILTERS.map((f) => (
              <Button
                key={f}
                size="sm"
                variant={status === f ? "default" : "outline"}
                className="rounded-full"
                onClick={() => setStatus(f)}
                aria-pressed={status === f}
              >
                {f === "all" ? "All" : f === "published" ? "Published" : "Drafts"}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="No matching packages"
          message="Try a different search term, category or status filter."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Package</TableHead>
                <TableHead className="hidden lg:table-cell">Owner</TableHead>
                <TableHead className="hidden sm:table-cell">Price / person</TableHead>
                <TableHead className="hidden md:table-cell">Min. guests</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((pkg) => (
                <TableRow key={pkg._id}>
                  <TableCell>
                    <p className="font-medium text-heading">{pkg.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {CATEGORY_LABELS[pkg.category as keyof typeof CATEGORY_LABELS] ??
                        pkg.category}
                      <span className="sm:hidden">
                        {" · "}
                        {formatMoney(pkg.pricePerPerson)}/person
                      </span>
                    </p>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {pkg.manager ? (
                      <>
                        <p className="text-sm text-heading">{pkg.manager.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {pkg.manager.businessName || "—"}
                        </p>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden font-medium sm:table-cell">
                    {formatMoney(pkg.pricePerPerson)}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {pkg.minimumGuests ?? pkg.minGuests}+
                  </TableCell>
                  <TableCell>
                    {pkg.isPublished !== false ? (
                      <Badge
                        variant="outline"
                        className="border-emerald-200 bg-emerald-50 text-emerald-700"
                      >
                        Published
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-amber-200 bg-amber-50 text-amber-700"
                      >
                        Draft
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDialog({ mode: "edit", pkg })}
                        aria-label={`Edit ${pkg.name}`}
                      >
                        <Pencil className="mr-1 size-3.5" aria-hidden />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(pkg)}
                        aria-label={`Delete ${pkg.name}`}
                      >
                        <Trash2 className="mr-1 size-3.5" aria-hidden />
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create / edit package (mount-only so the form re-initialises) */}
      {dialog ? (
        <PackageFormDialog
          key={dialog.mode === "edit" ? dialog.pkg?._id : "create"}
          mode={dialog.mode}
          pkg={dialog.pkg}
          onClose={() => setDialog(null)}
          onSaved={reload}
        />
      ) : null}

      {/* Delete confirmation */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this package?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `${deleteTarget.name} will be permanently removed from the catalogue. Existing bookings keep their history.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Keep package
            </Button>
            <Button variant="destructive" disabled={deleting} onClick={handleDelete}>
              {deleting ? "Deleting…" : "Yes, delete it"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
