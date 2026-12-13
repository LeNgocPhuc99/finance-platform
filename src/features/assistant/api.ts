import type { SupabaseClient } from "@supabase/supabase-js";

import type { ChatMessage } from "@/features/assistant/types";

// Keep in sync with `supabase/functions/ask-assistant`.
const MAX_MESSAGES = 10;
export const MAX_MESSAGE_LENGTH = 2000;
// Longer than the function's own Gemini timeout.
const REQUEST_TIMEOUT_MS = 45_000;

/**
 * Calls the `ask-assistant` Edge Function, which holds the Gemini key.
 * `history` ends with the new question; only its latest messages are sent.
 */
export async function askAssistant(
  supabase: SupabaseClient,
  context: string,
  history: ChatMessage[],
) {
  const messages = history
    .slice(-MAX_MESSAGES)
    .map(({ role, text }) => ({
      role,
      text: text.slice(0, MAX_MESSAGE_LENGTH),
    }));

  const { data, error } = await supabase.functions.invoke("ask-assistant", {
    body: { context, messages },
    timeout: REQUEST_TIMEOUT_MS,
  });
  if (error) throw error;

  const reply: unknown = data?.reply;
  if (typeof reply !== "string") throw new Error("No reply from the assistant");
  return reply.trim();
}
