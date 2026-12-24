"use client";

/**
 * Contact Us page - sends messages to the Express backend
 * (POST /api/contact) with client-side + server-side validation,
 * and loading / success / error states.
 */
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
import { API_BASE, CATEGORY_LABELS } from "@/lib/packages-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Status = "idle" | "loading" | "success" | "error";

const EVENT_TYPES = [
  "Wedding",
  "Corporate Event",
  "Birthday Party",
  "Boxed Meals",
  "Dessert Table",
  "Cultural Celebration",
  "Other",
];

const CONTACT_INFO = [
  {
    icon: Mail,
    label: "Email",
    value: "hello@caterly.com",
    href: "mailto:hello@caterly.com",
  },
  {
    icon: Phone,
    label: "Phone",
    value: "+1 (555) 012-3456",
    href: "tel:+15550123456",
  },
  {
    icon: MapPin,
    label: "Office",
    value: "12 Festival Way, Dhaka",
    href: undefined,
  },
  {
    icon: Clock,
    label: "Hours",
    value: "Sat - Thu, 9am - 7pm",
    href: undefined,
  },
];

function ContactContent() {
  const searchParams = useSearchParams();
  const requestedPackage = searchParams.get("package");

  const [status, setStatus] = useState<Status>("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: requestedPackage ? `Package enquiry: ${requestedPackage}` : "",
    eventType: EVENT_TYPES[0],
    message: requestedPackage
      ? `Hi Caterly, I'm interested in the "${requestedPackage}" package. Please share availability and next steps.`
      : "",
  });

  const update = (field: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "loading") return;

    // Quick client-side checks (the server validates again)
    if (form.name.trim().length < 2) {
      setStatus("error");
      setServerMessage("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setStatus("error");
      setServerMessage("Please enter a valid email address.");
      return;
    }
    if (form.message.trim().length < 10) {
      setStatus("error");
      setServerMessage("Please write a message of at least 10 characters.");
      return;
    }

    setStatus("loading");
    setServerMessage("");

    try {
      const res = await fetch(`${API_BASE}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          subject: [form.subject, form.eventType].filter(Boolean).join(" - "),
          message: form.message.trim(),
        }),
      });
      const body = await res.json().catch(() => null);

      if (!res.ok) {
        // Server-side validation errors come back as an errors[] array
        const detail = Array.isArray(body?.errors) && body.errors.length
          ? body.errors.join(" ")
          : body?.message;
        throw new Error(detail || "Could not send your message");
      }

      setStatus("success");
      setServerMessage(body?.message || "Message sent!");
    } catch (error) {
      setStatus("error");
      setServerMessage(
        error instanceof Error ? error.message : "Something went wrong, try again."
      );
    }
  };

  if (status === "success") {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-border bg-card px-6 py-16 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand/10 text-brand">
          <CheckCircle2 className="h-8 w-8" aria-hidden />
        </span>
        <h2 className="mt-5 font-display text-3xl font-semibold text-heading">
          Message sent!
        </h2>
        <p className="mt-3 text-body/80">{serverMessage}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Our team usually replies within 24 hours.
        </p>
        <Button
          onClick={() => {
            setStatus("idle");
            setServerMessage("");
            setForm({
              name: "",
              email: "",
              phone: "",
              subject: "",
              eventType: EVENT_TYPES[0],
              message: "",
            });
          }}
          variant="outline"
          className="mt-7 rounded-full border-brand/30 text-brand hover:bg-muted hover:text-brand"
        >
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-5">
      {/* Form */}
      <div className="lg:col-span-3">
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-heading">
            Tell us about your event
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Share a few details and we&apos;ll get back to you within 24 hours.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Full name *</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder="Jane Doe"
                  autoComplete="name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  placeholder="jane@example.com"
                  autoComplete="email"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone (optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  placeholder="+1 555 000 0000"
                  autoComplete="tel"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-type">Event type</Label>
                <Select
                  value={form.eventType}
                  onValueChange={(value) =>
                    update("eventType", value ?? EVENT_TYPES[0])
                  }
                >
                  <SelectTrigger id="event-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENT_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject">Subject (optional)</Label>
              <Input
                id="subject"
                value={form.subject}
                onChange={(e) => update("subject", e.target.value)}
                placeholder="Wedding catering for 120 guests"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">Message *</Label>
              <Textarea
                id="message"
                value={form.message}
                onChange={(e) => update("message", e.target.value)}
                placeholder="Tell us about your date, guest count and any dietary needs…"
                rows={5}
                required
              />
            </div>

            {status === "error" && serverMessage && (
              <p
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {serverMessage}
              </p>
            )}

            <Button
              type="submit"
              disabled={status === "loading"}
              className="w-full rounded-full bg-brand px-6 text-white hover:bg-brand-light sm:w-auto"
            >
              {status === "loading" ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  Sending…
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" aria-hidden />
                  Send message
                </>
              )}
            </Button>
          </form>
        </div>
      </div>

      {/* Contact info */}
      <div className="space-y-4 lg:col-span-2">
        {CONTACT_INFO.map(({ icon: Icon, label, value, href }) => {
          const inner = (
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="font-medium text-heading">{value}</p>
              </div>
            </div>
          );
          return (
            <div key={label} className="rounded-2xl border border-border bg-card p-5">
              {href ? (
                <a href={href} className="transition hover:text-brand">
                  {inner}
                </a>
              ) : (
                inner
              )}
            </div>
          );
        })}

        <div className="rounded-2xl bg-surface p-5">
          <p className="font-display text-base font-semibold text-heading">
            Prefer a package?
          </p>
          <p className="mt-1 text-sm text-body/80">
            {requestedPackage
              ? `Your enquiry for "${requestedPackage}" is ready to send.`
              : "Browse our packages and enquire straight from any package page."}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Available categories:{" "}
            {Object.values(CATEGORY_LABELS).join(", ")}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <div className="bg-background">
      {/* Header */}
      <div className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className="text-sm font-semibold tracking-widest text-brand uppercase">
            Contact us
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-heading sm:text-5xl">
            Let&apos;s plan something delicious
          </h1>
          <p className="mt-3 max-w-2xl text-body/80">
            Questions about a package, a custom menu, or partnering with
            Caterly? We&apos;d love to hear from you.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-3xl bg-muted" role="status" />
          }
        >
          <ContactContent />
        </Suspense>
      </div>
    </div>
  );
}
