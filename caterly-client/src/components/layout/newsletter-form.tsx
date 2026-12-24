"use client";

/**
 * Newsletter signup - POSTs to the Express backend and shows
 * loading / success / error states.
 */
import { useState } from "react";
import { Check, Loader2, Mail } from "lucide-react";
import { API_BASE } from "@/lib/packages-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Status = "idle" | "loading" | "success" | "error";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "loading") return;

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch(`${API_BASE}/api/newsletter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const body = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(body?.message || "Subscription failed");
      }

      setStatus("success");
      setMessage(body?.message || "You're subscribed!");
      setEmail("");
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error ? error.message : "Something went wrong, try again."
      );
    }
  };

  if (status === "success") {
    return (
      <p
        className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm text-pink-100"
        role="status"
      >
        <Check className="h-4 w-4 shrink-0 text-pink-200" aria-hidden />
        {message}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2" noValidate>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Mail
            className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-pink-200"
            aria-hidden
          />
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status === "error") setStatus("idle");
            }}
            placeholder="you@example.com"
            aria-label="Email address"
            className="h-11 rounded-full border-white/20 bg-white/10 pl-9 text-white placeholder:text-pink-200/70 focus-visible:border-pink-200 focus-visible:ring-pink-200"
          />
        </div>
        <Button
          type="submit"
          disabled={status === "loading"}
          className="h-11 shrink-0 rounded-full bg-white px-5 text-heading hover:bg-pink-100"
        >
          {status === "loading" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            "Subscribe"
          )}
        </Button>
      </div>
      {status === "error" && (
        <p className="text-xs text-pink-200" role="alert">
          {message}
        </p>
      )}
    </form>
  );
}
