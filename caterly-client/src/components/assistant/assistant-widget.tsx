"use client";

/**
 * Caterly Assistant - floating chat widget for the public site.
 *
 * - FAB bottom-right on every page (mounted once in app/layout.tsx)
 * - Sending a message requires a signed-in session (protects the
 *   Gemini quota); anonymous visitors get a "Log in to chat" prompt
 * - Loading indicator while the backend calls Gemini, inline error
 *   state with retry (the draft input is kept on failure)
 */
import * as React from "react";
import Link from "next/link";
import { MessageCircle, X, Send, Sparkles } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  sendAssistantMessage,
  AssistantApiError,
  type AssistantMessage,
} from "@/lib/assistant-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  Message,
  MessageGroup,
  MessageAvatar,
  MessageContent,
} from "@/components/ui/message";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { cn } from "cn";

const WELCOME_MESSAGE: AssistantMessage = {
  role: "assistant",
  content:
    "Hi! I'm Caterly Assistant. Tell me about your event - type, guest count, budget per person, and any food preferences - and I'll recommend packages from our current menu. You can also ask how bookings and payments work.",
};

const SUGGESTIONS = [
  "Wedding for 100 guests",
  "Corporate lunch under $40/person",
  "Vegetarian options",
  "How do bookings and payments work?",
];

function CaterlyAssistant() {
  const { data: session, isPending } = authClient.useSession();
  const signedIn = !!session;

  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<AssistantMessage[]>([
    WELCOME_MESSAGE,
  ]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<{ text: string; login: boolean } | null>(
    null
  );

  const listRef = React.useRef<HTMLDivElement>(null);

  // Keep the newest message in view
  React.useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, open]);

  const send = async (raw: string) => {
    const content = raw.trim();
    if (!content || loading) return;
    if (!signedIn) {
      setError({ text: "Please log in to chat with Caterly Assistant.", login: true });
      return;
    }

    const next: AssistantMessage[] = [
      ...messages,
      { role: "user", content },
    ];
    setMessages(next);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const reply = await sendAssistantMessage(next);
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      // Keep the conversation as-is so the user can simply retry
      const status = err instanceof AssistantApiError ? err.status : 0;
      setError({
        text:
          err instanceof Error && err.message
            ? err.message
            : "Something went wrong. Please try again.",
        login: status === 401,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating action button */}
      <button
        type="button"
        aria-label={open ? "Close Caterly Assistant" : "Open Caterly Assistant"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="fixed right-5 bottom-5 z-50 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {open ? (
          <X className="size-6" aria-hidden />
        ) : (
          <MessageCircle className="size-6" aria-hidden />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Caterly Assistant"
          className="fixed right-5 bottom-24 z-50 flex h-[min(34rem,calc(100dvh-8rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center gap-3 border-b bg-primary px-4 py-3 text-primary-foreground">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary-foreground/20">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">Caterly Assistant</p>
              <p className="text-xs opacity-80">
                Recommends real packages from our menu
              </p>
            </div>
            <button
              type="button"
              aria-label="Close chat"
              onClick={() => setOpen(false)}
              className="ml-auto rounded-md p-1 transition-colors hover:bg-primary-foreground/20"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            <MessageGroup>
              {messages.map((message, index) => (
                <Message
                  key={index}
                  align={message.role === "user" ? "end" : "start"}
                >
                  {message.role === "assistant" && (
                    <MessageAvatar className="bg-primary text-primary-foreground">
                      <Sparkles className="size-4" aria-hidden />
                    </MessageAvatar>
                  )}
                  <MessageContent>
                    <Bubble
                      variant={message.role === "user" ? "default" : "secondary"}
                      align={message.role === "user" ? "end" : "start"}
                    >
                      <BubbleContent className="whitespace-pre-wrap">
                        {message.content}
                      </BubbleContent>
                    </Bubble>
                  </MessageContent>
                </Message>
              ))}

              {loading && (
                <Message align="start">
                  <MessageAvatar className="bg-primary text-primary-foreground">
                    <Sparkles className="size-4" aria-hidden />
                  </MessageAvatar>
                  <MessageContent>
                    <Bubble variant="secondary" align="start">
                      <BubbleContent className="flex items-center gap-2 text-muted-foreground">
                        <Spinner />
                        Thinking&hellip;
                      </BubbleContent>
                    </Bubble>
                  </MessageContent>
                </Message>
              )}
            </MessageGroup>

            {/* Inline error with retry (input keeps its draft) */}
            {error && (
              <p
                role="alert"
                className={cn(
                  "rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                )}
              >
                {error.text}{" "}
                {error.login && (
                  <Link href="/login" className="font-medium underline">
                    Log in
                  </Link>
                )}
                {!error.login && !loading && "Your message was not lost - try again."}
              </p>
            )}
          </div>

          {/* Quick suggestions - only for a fresh, signed-in conversation */}
          {signedIn && messages.length === 1 && !loading && (
            <div className="flex flex-wrap gap-2 border-t px-4 py-3">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => send(suggestion)}
                  className="rounded-full border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {/* Input / login prompt */}
          <div className="border-t px-4 py-3">
            {isPending ? (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Spinner />
                Checking your session&hellip;
              </p>
            ) : signedIn ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void send(input);
                }}
                className="flex items-center gap-2"
              >
                <Input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Describe your event..."
                  maxLength={4000}
                  aria-label="Message Caterly Assistant"
                  disabled={loading}
                  className="h-9"
                />
                <Button
                  type="submit"
                  size="icon"
                  aria-label="Send message"
                  disabled={loading || !input.trim()}
                >
                  <Send className="size-4" aria-hidden />
                </Button>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  Log in to chat with the assistant.
                </p>
                <Button render={<Link href="/login" />} size="sm">
                  Log in
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default CaterlyAssistant;
