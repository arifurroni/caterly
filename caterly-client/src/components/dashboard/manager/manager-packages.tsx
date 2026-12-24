"use client";

/**
 * Package management for the manager's own packages: create, edit,
 * publish/unpublish, delete.
 *
 * The create/edit form (incl. menu items) lives in the shared
 * PackageFormDialog; it is mounted only while open so the form always
 * initialises from the current target. Everything is sent to the
 * backend (POST/PUT/DELETE /api/packages) - the server validates and
 * the ownership check (own packages only) happens there too.
 */
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useManagerPackages } from "@/hooks/use-manager";
import { deleteManagerPackage } from "@/lib/manager-api";
import {
  CATEGORY_LABELS,
  type CateringPackage,
} from "@/lib/packages-api";
import { formatMoney } from "@/lib/booking-utils";
import PackageFormDialog from "@/components/dashboard/package-form-dialog";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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

export function ManagerPackagesSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading packages">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-64 rounded-2xl" />
      <span className="sr-only">Loading packages</span>
    </div>
  );
}

export default function ManagerPackages() {
  const { data: packages, loading, error, reload } = useManagerPackages();

  const [dialog, setDialog] = useState<{
    mode: "create" | "edit";
    pkg: CateringPackage | null;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CateringPackage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteManagerPackage(deleteTarget._id);
      toast.add({
        type: "success",
        title: "Package deleted",
        description: `${deleteTarget.name} has been removed.`,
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

  if (loading) return <ManagerPackagesSkeleton />;

  if (error) {
    return (
      <ErrorState
        title="Couldn't load your packages"
        message={error}
        onRetry={reload}
      />
    );
  }

  const list = packages ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
            Packages
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {list.length} package{list.length === 1 ? "" : "s"} in your catalogue
          </p>
        </div>
        <Button onClick={() => setDialog({ mode: "create", pkg: null })}>
          <Plus className="mr-1.5 size-4" aria-hidden />
          New package
        </Button>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="No packages yet"
          message="Create your first catering package - you can add menu items to it right away."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Package</TableHead>
                <TableHead className="hidden sm:table-cell">Price / person</TableHead>
                <TableHead className="hidden md:table-cell">Min. guests</TableHead>
                <TableHead className="hidden md:table-cell">Menu items</TableHead>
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
                      {CATEGORY_LABELS[pkg.category] ?? pkg.category}
                      <span className="sm:hidden">
                        {" · "}
                        {formatMoney(pkg.pricePerPerson)}/person
                      </span>
                    </p>
                  </TableCell>
                  <TableCell className="hidden font-medium sm:table-cell">
                    {formatMoney(pkg.pricePerPerson)}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {pkg.minimumGuests ?? pkg.minGuests}+
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {pkg.menuItems?.length ?? 0}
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
                ? `${deleteTarget.name} will be permanently removed from your catalogue. Existing bookings keep their history.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Keep package
            </Button>
            <Button
              variant="destructive"
              disabled={deleting}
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
