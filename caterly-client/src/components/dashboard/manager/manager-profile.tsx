"use client";

/**
 * Manager profile: business details (GET/PATCH /api/auth/profile on
 * the Express backend) plus the account name/password cards reused
 * from the customer profile (BetterAuth).
 *
 * The backend only accepts the four whitelisted business fields -
 * role/email can never be changed from here.
 */
import { useState } from "react";
import { Building2, Mail, MapPin, Phone } from "lucide-react";
import { useBusinessProfile } from "@/hooks/use-manager";
import {
  updateBusinessProfile,
  type BusinessProfile,
} from "@/lib/manager-api";
import ProfileView from "@/components/dashboard/profile-view";
import { ErrorState } from "@/components/shared/states";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type BusinessDraft = Pick<
  BusinessProfile,
  "businessName" | "businessPhone" | "businessAddress" | "businessDescription"
>;

const FIELDS: Array<{ key: keyof BusinessDraft; label: string; icon: typeof Mail }> = [
  { key: "businessName", label: "Business name", icon: Building2 },
  { key: "businessPhone", label: "Business phone", icon: Phone },
  { key: "businessAddress", label: "Business address", icon: MapPin },
];

function BusinessCardSkeleton() {
  return (
    <Skeleton className="h-80 rounded-2xl" role="status" aria-label="Loading business profile" />
  );
}

function BusinessProfileCard() {
  const { data: profile, loading, error, reload } = useBusinessProfile();
  // `saved` holds the latest server response so a save doesn't flash a
  // skeleton; `draft` is null until the manager edits a field (values
  // derive from base instead of syncing via an effect).
  const [saved, setSaved] = useState<BusinessProfile | null>(null);
  const [draft, setDraft] = useState<BusinessDraft | null>(null);
  const [saving, setSaving] = useState(false);

  if (loading) return <BusinessCardSkeleton />;

  if (error || !profile) {
    return (
      <ErrorState
        title="Couldn't load your business profile"
        message={error ?? "Something went wrong while loading your profile."}
        onRetry={reload}
      />
    );
  }

  const base = saved ?? profile;
  const values: BusinessDraft = {
    businessName: draft?.businessName ?? base.businessName,
    businessPhone: draft?.businessPhone ?? base.businessPhone,
    businessAddress: draft?.businessAddress ?? base.businessAddress,
    businessDescription:
      draft?.businessDescription ?? base.businessDescription,
  };
  const dirty = (Object.keys(values) as Array<keyof BusinessDraft>).some(
    (key) => values[key] !== base[key]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !dirty) return;
    setSaving(true);
    try {
      const updated = await updateBusinessProfile(values);
      setSaved(updated);
      setDraft(null);
      toast.add({
        type: "success",
        title: "Business profile saved",
        description: "Your business details have been updated.",
      });
    } catch (err) {
      toast.add({
        type: "error",
        title: "Couldn't save business profile",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const setField = (key: keyof BusinessDraft, value: string) =>
    setDraft((prev) => ({ ...(prev ?? values), [key]: value }));

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Business profile</CardTitle>
        <CardDescription>
          Shown to customers on your packages and booking requests.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map(({ key, label, icon: Icon }) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={`business-${key}`}>{label}</Label>
                <div className="relative">
                  <Icon
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id={`business-${key}`}
                    value={values[key]}
                    onChange={(e) => setField(key, e.target.value)}
                    className="pl-9"
                    maxLength={key === "businessName" ? 120 : key === "businessPhone" ? 40 : 300}
                    placeholder={
                      key === "businessName"
                        ? "e.g. Sarah's Catering Co"
                        : key === "businessPhone"
                          ? "e.g. +8801700000000"
                          : "e.g. Gulshan, Dhaka"
                    }
                  />
                </div>
              </div>
            ))}
            <div className="space-y-2">
              <Label htmlFor="business-email">Account email</Label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="business-email"
                  value={profile.email}
                  className="pl-9"
                  disabled
                  readOnly
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="business-description">Business description</Label>
            <Textarea
              id="business-description"
              value={values.businessDescription}
              onChange={(e) => setField("businessDescription", e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Describe your catering business, specialties and service area."
            />
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="submit"
              disabled={!dirty || saving}
              className="sm:w-auto"
            >
              {saving ? (
                <>
                  <Spinner className="mr-2" aria-hidden />
                  Saving…
                </>
              ) : (
                "Save business profile"
              )}
            </Button>
            {dirty ? (
              <p className="text-xs text-muted-foreground">
                Unsaved changes
              </p>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function ManagerProfileSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading profile">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-80 rounded-2xl" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
      <span className="sr-only">Loading profile</span>
    </div>
  );
}

export default function ManagerProfile() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
          Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account and business details.
        </p>
      </div>

      <BusinessProfileCard />

      {/* Account details + change password (shared with customer profile) */}
      <ProfileView heading={false} />
    </div>
  );
}
