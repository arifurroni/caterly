/**
 * Caterly Assistant API client - talks to POST /api/ai/chat.
 *
 * The Gemini API key NEVER reaches this file: the backend reads it
 * from its own .env and calls Gemini server-side. Here we only send
 * the conversation (JWT via the same flow as lib/booking-api.ts) and
 * receive the reply text.
 *
 * Errors: sendAssistantMessage throws AssistantApiError with the HTTP
 * status so the widget can show 401 (log in) vs transient failures.
 */
import { getAuthToken, API_BASE } from "@/lib/api";

/** "assistant" is mapped to Gemini's "model" role on the wire. */
export type AssistantRole = "user" | "assistant";

export interface AssistantMessage {
  role: AssistantRole;
  content: string;
}

interface ChatApiResponse {
  success: boolean;
  message: string;
  data?: { reply: string; model?: string };
  errors?: string[];
}

/** Error with the HTTP status attached (401 = session expired, etc.). */
export class AssistantApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AssistantApiError";
    this.status = status;
  }
}

/**
 * Send the conversation so far and return the assistant's reply.
 * The full history is sent so Gemini has context; the backend trims
 * it to a sane length before calling the model.
 */
export async function sendAssistantMessage(
  messages: AssistantMessage[]
): Promise<string> {
  const token = await getAuthToken();
  if (!token) {
    throw new AssistantApiError("Please log in to chat with Caterly Assistant", 401);
  }

  const payload = messages.map((message) => ({
    role: message.role === "user" ? "user" : "model",
    content: message.content,
  }));

  const res = await fetch(`${API_BASE}/api/ai/chat`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ messages: payload }),
  });

  const body: ChatApiResponse | null = await res.json().catch(() => null);

  if (!res.ok || !body?.success || !body.data?.reply) {
    throw new AssistantApiError(
      body?.message || `Request failed (${res.status})`,
      res.status
    );
  }

  return body.data.reply;
}
