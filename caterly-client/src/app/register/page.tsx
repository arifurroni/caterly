"use client";

/**
 * Email / password registration (BetterAuth).
 * The role is NEVER sent - BetterAuth forces it to "customer" server-side.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChefHat, Loader2, UserPlus } from "lucide-react";
import { signUp } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const update = (field: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setError("");

    if (form.name.trim().length < 2) {
      setError("Please enter your full name");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }

    setPending(true);

    const { error } = await signUp.email({
      name: form.name.trim(),
      email: form.email,
      password: form.password,
    });

    if (error) {
      setError(error.message || "Could not create your account");
      setPending(false);
      return;
    }

    // Auto-signed in after registration -> go home as a customer
    router.push("/");
    router.refresh();
  };

  return (
    <div className="section-pad bg-surface">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-lg shadow-brand/5 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
            <ChefHat className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold text-heading">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Join Caterly as a customer - it&apos;s free
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              required
              autoComplete="name"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Jane Doe"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              required
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              placeholder="At least 8 characters"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirm password</Label>
            <Input
              id="confirm"
              type="password"
              required
              autoComplete="new-password"
              value={form.confirm}
              onChange={(e) => update("confirm", e.target.value)}
              placeholder="Repeat your password"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={pending}
            className="w-full rounded-full bg-brand text-white hover:bg-brand-light"
          >
            {pending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <UserPlus className="mr-2 h-4 w-4" aria-hidden />
            )}
            {pending ? "Creating account…" : "Create account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-brand hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
