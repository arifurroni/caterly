"use client";

/**
 * Shared user-management view backing BOTH /dashboard/admin/managers
 * (role=manager) and /dashboard/admin/customers (role=customer).
 *
 * - server-side filtering: ?role= + debounced ?search= + ?status=
 * - secure role changes: a select + Apply -> confirmation dialog ->
 *   PATCH /api/admin/users/:id/role (the backend rejects self-changes
 *   and unknown roles, so the UI also disables the caller's own row)
 * - activate/deactivate with a confirmation dialog -> PATCH .../status
 *   (a deactivated account gets 403 on its very next API request)
 */
import { useMemo, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useAdminUsers, useDebounced } from "@/hooks/use-admin";
import {
  changeUserRole,
  changeUserStatus,
  type AdminUser,
  type UserRole,
  type UserStatus,
} from "@/lib/admin-api";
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

type StatusFilter = "All" | UserStatus;
const STATUS_FILTERS: StatusFilter[] = ["All", "active", "inactive"];
const ROLE_OPTIONS: UserRole[] = ["customer", "manager", "admin"];

const ROLE_LABELS: Record<UserRole, string> = {
  customer: "Customer",
  manager: "Manager",
  admin: "Admin",
};

export function AdminUsersSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading users">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-64 rounded-2xl" />
      <span className="sr-only">Loading users</span>
    </div>
  );
}

export default function AdminUsersView({ role }: { role: "manager" | "customer" }) {
  const { data: session } = authClient.useSession();
  const selfId = session?.user?.id ?? null;

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [status, setStatus] = useState<StatusFilter>("All");

  const { data: users, loading, error, reload } = useAdminUsers({
    role,
    status: status === "All" ? undefined : status,
    search: debouncedSearch.trim() || undefined,
  });

  // Pending role change per row (select state) + confirmation targets.
  const [pendingRoles, setPendingRoles] = useState<Record<string, UserRole>>({});
  const [confirm, setConfirm] = useState<
    | { kind: "role"; user: AdminUser; role: UserRole }
    | { kind: "status"; user: AdminUser; status: UserStatus }
    | null
  >(null);
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => users ?? [], [users]);
  const isManagerView = role === "manager";

  const handleConfirm = async () => {
    if (!confirm || busy) return;
    setBusy(true);
    try {
      if (confirm.kind === "role") {
        await changeUserRole(confirm.user.id, confirm.role);
        toast.add({
          type: "success",
          title: "Role updated",
          description: `${confirm.user.name} is now ${ROLE_LABELS[confirm.role].toLowerCase()}.`,
        });
      } else {
        await changeUserStatus(confirm.user.id, confirm.status);
        toast.add({
          type: "success",
          title: confirm.status === "inactive" ? "Account deactivated" : "Account activated",
          description:
            confirm.status === "inactive"
              ? `${confirm.user.name} can no longer sign in to Caterly.`
              : `${confirm.user.name} can sign in again.`,
        });
      }
      setConfirm(null);
      reload();
    } catch (err) {
      toast.add({
        type: "error",
        title: confirm.kind === "role" ? "Couldn't change role" : "Couldn't change status",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <AdminUsersSkeleton />;

  if (error) {
    return (
      <ErrorState
        title={`Couldn't load ${isManagerView ? "managers" : "customers"}`}
        message={error}
        onRetry={reload}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
          {isManagerView ? "Catering managers" : "Customers"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isManagerView
            ? "Authorize catering managers, change their role or deactivate their accounts."
            : "View every customer, promote them to staff roles or deactivate their accounts."}
        </p>
      </div>

      {/* --- search + status filter --- */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${isManagerView ? "managers" : "customers"} by name or email…`}
            aria-label="Search users"
            className="pr-8"
          />
          {search ? (
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ✕
            </button>
          ) : null}
        </div>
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
              {f === "All" ? "All" : f === "active" ? "Active" : "Inactive"}
            </Button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title={
            search || status !== "All"
              ? "No matching users"
              : isManagerView
                ? "No managers yet"
                : "No customers yet"
          }
          message={
            search || status !== "All"
              ? "Try a different search term or status filter."
              : isManagerView
                ? "Promote a customer to manager from the Customers page to authorize them."
                : "New accounts appear here as soon as people sign up."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>User</TableHead>
                <TableHead className="hidden sm:table-cell">Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Joined</TableHead>
                <TableHead className="hidden md:table-cell">Bookings</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((user) => {
                const isSelf = selfId !== null && user.id === selfId;
                const selectedRole = pendingRoles[user.id] ?? user.role;
                const roleChanged = selectedRole !== user.role;

                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <p className="font-medium text-heading">
                        {user.name || "Unnamed user"}
                        {isSelf ? (
                          <Badge variant="outline" className="ml-2 font-normal">
                            You
                          </Badge>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                        {user.businessName ? ` · ${user.businessName}` : ""}
                      </p>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge
                        variant="outline"
                        className={
                          user.role === "admin"
                            ? "border-brand/30 bg-brand/10 text-brand"
                            : user.role === "manager"
                              ? "border-sky-200 bg-sky-50 text-sky-700"
                              : "border-border bg-muted/50 text-muted-foreground"
                        }
                      >
                        {ROLE_LABELS[user.role]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {user.status === "active" ? (
                        <Badge
                          variant="outline"
                          className="border-emerald-200 bg-emerald-50 text-emerald-700"
                        >
                          Active
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-amber-200 bg-amber-50 text-amber-700"
                        >
                          Inactive
                        </Badge>
                      )}
                      <span className="ml-1 text-xs text-muted-foreground sm:hidden">
                        · {ROLE_LABELS[user.role]}
                      </span>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground lg:table-cell">
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {user.bookingCount}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:justify-end">
                        <NativeSelect
                          className="w-32"
                          value={selectedRole}
                          disabled={isSelf}
                          aria-label={`Role for ${user.name}`}
                          onChange={(e) =>
                            setPendingRoles((prev) => ({
                              ...prev,
                              [user.id]: e.target.value as UserRole,
                            }))
                          }
                        >
                          {ROLE_OPTIONS.map((r) => (
                            <NativeSelectOption key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </NativeSelectOption>
                          ))}
                        </NativeSelect>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isSelf || !roleChanged}
                          onClick={() =>
                            setConfirm({ kind: "role", user, role: selectedRole })
                          }
                          aria-label={`Apply role ${ROLE_LABELS[selectedRole]} for ${user.name}`}
                        >
                          Apply
                        </Button>
                        {user.status === "active" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            disabled={isSelf}
                            onClick={() =>
                              setConfirm({ kind: "status", user, status: "inactive" })
                            }
                            aria-label={`Deactivate ${user.name}`}
                          >
                            Deactivate
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isSelf}
                            onClick={() =>
                              setConfirm({ kind: "status", user, status: "active" })
                            }
                            aria-label={`Activate ${user.name}`}
                          >
                            Activate
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* --- confirmation for role / status changes --- */}
      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setConfirm(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.kind === "role"
                ? "Change this user's role?"
                : confirm?.status === "inactive"
                  ? "Deactivate this account?"
                  : "Activate this account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "role"
                ? `${confirm.user.name} will go from ${ROLE_LABELS[confirm.user.role]} to ${
                    ROLE_LABELS[confirm.role]
                  }. They gain or lose dashboard access on their very next request.`
                : confirm?.kind === "status"
                  ? confirm.status === "inactive"
                    ? `${confirm.user.name} will be signed out of all admin and dashboard APIs until reactivated.`
                    : `${confirm.user.name} will be able to sign in and use Caterly again.`
                  : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant={
                confirm?.kind === "status" && confirm.status === "inactive"
                  ? "destructive"
                  : "default"
              }
              disabled={busy}
              onClick={handleConfirm}
            >
              {busy
                ? "Saving…"
                : confirm?.kind === "role"
                  ? "Yes, change role"
                  : confirm?.status === "inactive"
                    ? "Yes, deactivate"
                    : "Yes, activate"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
