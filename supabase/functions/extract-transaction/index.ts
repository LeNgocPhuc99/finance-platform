// Sends a receipt photo or voice note to Gemini. Runs on Supabase (Deno) so the
// Gemini key never ships in the app. Secret: GEMINI_API_KEY.
// Self-contained on purpose, so it can also be pasted into the dashboard editor.
import { createClient } from "npm:@supabase/supabase-js@2";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent";
const GEMINI_TIMEOUT_MS = 30_000;
// Base64 characters, about 7 MB of file. Gemini caps inline requests at 20 MB.
const MAX_DATA_LENGTH = 10_000_000;

// Keep in sync with `src/constants/categories.ts`. The app drops unknown keys.
const EXPENSE_KEYS = [
  "food", "groceries", "transport", "shopping", "entertainment", "health",
  "utilities", "rent", "education", "travel", "insurance", "subscriptions",
  "emi", "personal_care", "other",
];
const INCOME_KEYS = [
  "salary", "freelance", "business", "investment", "gift", "other_income",
];

const MIME_TYPES = {
  receipt: ["image/jpeg", "image/png", "image/webp", "image/heic"],
  voice: [
    "audio/m4a", "audio/mp4", "audio/mpeg", "audio/mp3", "audio/wav",
    "audio/aac", "audio/ogg", "audio/webm", "audio/flac",
  ],
};

type Kind = keyof typeof MIME_TYPES;

type ExtractRequest = {
  kind: Kind;
  mimeType: string;
  /** Base64 file content. */
  data: string;
  /** The caller's local date, yyyy-MM-dd. The server clock is UTC. */
  today: string;
};

const reply = (status: number, body: unknown) =>
  Response.json(body, { status });

/** RLS lets a signed-in user read exactly their own `users` row. */
async function isSignedIn(req: Request) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  const apiKey = req.headers.get("apikey");
  if (!token || !apiKey) return false;

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, apiKey, {
    accessToken: () => Promise.resolve(token),
  });
  const { data, error } = await supabase
    .from("users")
    .select("clerk_id")
    .limit(1);
  return !error && data.length === 1;
}

function isExtractRequest(body: unknown): body is ExtractRequest {
  const { kind, mimeType, data, today } = (body ?? {}) as ExtractRequest;
  return (
    (kind === "receipt" || kind === "voice") &&
    MIME_TYPES[kind].includes(mimeType) &&
    typeof data === "string" &&
    data.length > 0 &&
    typeof today === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(today) &&
    !Number.isNaN(Date.parse(today))
  );
}

function buildPrompt(kind: Kind, today: string) {
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "UTC",
  }).format(new Date(today));

  if (kind === "receipt") {
    return `You are reading a receipt photo for a personal finance app. Extract the transaction details.

- "type" is always "EXPENSE" for a receipt.
- "amount" is the final total paid (a plain number, no currency symbols).
- "category" must be exactly one of: ${EXPENSE_KEYS.join(", ")}.
- "description" is a short label, ideally the merchant/store name.
- "date" is the receipt date in YYYY-MM-DD format, if visible.
- "transcript" should be null.
- If any field can't be confidently determined from the image, set it to null. Do not guess.`;
  }

  return `You are transcribing a short voice note for a personal finance app where the user is logging a transaction (e.g. "I spent 400 on groceries yesterday" or "Got 5000 rupees freelance payment today"). Today is ${weekday}, ${today}. Extract the transaction details.

- "type" is "EXPENSE" or "INCOME" based on what the user said.
- "amount" is the amount mentioned (a plain number, no currency symbols).
- "category" must be exactly one of the expense list if type is EXPENSE (${EXPENSE_KEYS.join(", ")}) or the income list if type is INCOME (${INCOME_KEYS.join(", ")}).
- "description" is a short label summarizing what it was for.
- "date" should be null unless the user clearly mentioned a date (e.g. "yesterday", "on Monday"). Resolve relative dates to YYYY-MM-DD from today's date.
- "transcript" is the verbatim transcription of what was said.
- If any field can't be confidently determined, set it to null. Do not guess.`;
}

function responseSchema(kind: Kind) {
  const receipt = kind === "receipt";
  return {
    type: "object",
    properties: {
      type: {
        type: "string",
        enum: receipt ? ["EXPENSE"] : ["EXPENSE", "INCOME"],
        nullable: true,
      },
      amount: { type: "number", nullable: true },
      category: {
        type: "string",
        enum: receipt ? EXPENSE_KEYS : [...EXPENSE_KEYS, ...INCOME_KEYS],
        nullable: true,
      },
      description: { type: "string", nullable: true },
      date: { type: "string", nullable: true },
      transcript: { type: "string", nullable: true },
    },
    required: [
      "type", "amount", "category", "description", "date", "transcript",
    ],
  };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return reply(405, { error: "Use POST" });
  if (!(await isSignedIn(req))) return reply(401, { error: "Not signed in" });

  const body = await req.json().catch(() => null);
  if (!isExtractRequest(body)) return reply(400, { error: "Invalid request" });
  if (body.data.length > MAX_DATA_LENGTH) {
    return reply(413, { error: "File too large" });
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set");
    return reply(500, { error: "Extraction is not configured" });
  }

  try {
    const res = await fetch(GEMINI_URL, {
      method: "POST",
      // A header, not `?key=`, so the key does not end up in URL logs.
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: buildPrompt(body.kind, body.today) },
              { inlineData: { mimeType: body.mimeType, data: body.data } },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: responseSchema(body.kind),
        },
      }),
    });

    if (!res.ok) {
      // Logged here only; the app gets a generic message.
      console.error("Gemini request failed:", res.status, await res.text());
      return reply(res.status === 429 ? 429 : 502, {
        error: "Extraction failed",
      });
    }

    const result = await res.json();
    const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Empty response from Gemini");

    return reply(200, JSON.parse(text));
  } catch (error) {
    console.error("Extraction error:", error);
    return reply(502, { error: "Extraction failed" });
  }
});
