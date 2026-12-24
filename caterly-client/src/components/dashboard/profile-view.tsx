"use client";

/**
 * Profile management: update display name and change password via
 * BetterAuth (the Express backend is not involved in auth).
 *
 * `heading={false}` hides the page heading so the manager profile can
 * reuse these two cards under its own heading (default: shown).
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, IdCard, Mail, ShieldCheck, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";

function initials(name: string | null | undefined, email: string): string {
  const source = name?.trim() || email;
  return source
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading profile">
      <Skeleton className="h-9 w-48" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
      <span className="sr-only">Loading profile</span>
    </div>
  );
}

export default function ProfileView({ heading = true }: { heading?: boolean }) {
  const { data: session, isPending, refetch } = authClient.useSession();
  const router = useRouter();

  const user = session?.user;
  const role = (user as { role?: string } | undefined)?.role ?? "customer";

  // null = not edited yet - the field derives from the session instead
  // of syncing via an effect (avoids setState-in-effect).
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const name = nameDraft ?? user?.name ?? "";
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const profileDirty = user ? name.trim() !== user.name && name.trim().length > 0 : false;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || savingProfile || !profileDirty) return;
    setSavingProfile(true);
    try {
      const { error } = await authClient.updateUser({ name: name.trim() });
      if (error) {
        toast.add({
          type: "error",
          title: "Couldn't update profile",
          description: error.message || "Please try again.",
        });
      } else {
        toast.add({
          type: "success",
          title: "Profile updated",
          description: "Your display name has been saved.",
        });
        setNameDraft(null); // re-derive from the refreshed session
        await refetch();
        router.refresh();
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPassword) return;

    if (newPassword.length < 8) {
      toast.add({
        type: "error",
        title: "Password too short",
        description: "The new password must be at least 8 characters.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.add({
        type: "error",
        title: "Passwords don't match",
        description: "Re-type the confirmation and try again.",
      });
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
      });
      if (error) {
        toast.add({
          type: "error",
          title: "Couldn't change password",
          description: error.message || "Check your current password.",
        });
      } else {
        toast.add({
          type: "success",
          title: "Password changed",
          description: "Use your new password the next time you sign in.",
        });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } finally {
      setSavingPassword(false);
    }
  };

  if (isPending || !user) return <ProfileSkeleton />;

  return (
    <div className="space-y-6">
      {heading ? (
        <div>
          <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
            Profile
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your account details and password.
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account summary + display name */}
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Account details</CardTitle>
            <CardDescription>
              Your name is shown across Caterly (bookings, dashboard).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar className="size-14">
                <AvatarFallback className="bg-brand/10 text-base font-semibold text-brand">
                  {initials(user.name, user.email)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-medium text-heading">
                  {user.name || user.email}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
              </div>
              <Badge variant="outline" className="ml-auto capitalize">
                {role}
              </Badge>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="profile-name">Display name</Label>
                <div className="relative">
                  <UserRound
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="profile-name"
                    value={name}
                    onChange={(e) => setNameDraft(e.target.value)}
                    className="pl-9"
                    placeholder="Your name"
                    autoComplete="name"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="profile-email">Email</Label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="profile-email"
                    value={user.email}
                    className="pl-9"
                    disabled
                    readOnly
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Contact support to change your email address.
                </p>
              </div>

              <Button
                type="submit"
                disabled={!profileDirty || savingProfile}
                className="w-full sm:w-auto"
              >
                {savingProfile ? (
                  <>
                    <Spinner className="mr-2" aria-hidden />
                    Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </form>

            <dl className="grid grid-cols-1 gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-2 text-muted-foreground">
                <CalendarDays className="size-4" aria-hidden />
                Member since{" "}
                <span className="font-medium text-heading">
                  {new Date(user.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <IdCard className="size-4" aria-hidden />
                <span className="truncate font-mono text-xs text-heading">
                  {user.id}
                </span>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Change password */}
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>
              Use at least 8 characters and avoid reuse of old passwords.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current-password">Current password</Label>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm new password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  aria-hidden
                />
                Passwords are stored by BetterAuth (never in plain text) and
                verified server-side.
              </div>

              <Button
                type="submit"
                disabled={savingPassword || !currentPassword || !newPassword}
                className="w-full sm:w-auto"
              >
                {savingPassword ? (
                  <>
                    <Spinner className="mr-2" aria-hidden />
                    Updating…
                  </>
                ) : (
                  "Update password"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
