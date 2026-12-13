import type { SupabaseClient } from "@supabase/supabase-js";
import { format } from "date-fns";
import { z } from "zod";

import {
  CATEGORIES,
  CATEGORY_KEYS_EXPENSE,
  CATEGORY_KEYS_INCOME,
} from "@/constants/categories";
import type { ExtractedTransaction } from "@/features/transaction/types";

// Longer than the function's own Gemini timeout, to allow for the upload.
const REQUEST_TIMEOUT_MS = 45_000;

// The model's output is untrusted: a field that does not fit becomes null.
const extractedSchema = z.object({
  type: z.enum(["EXPENSE", "INCOME"]).nullable().catch(null),
  amount: z.number().min(0.01).lt(1e12).nullable().catch(null),
  category: z
    .enum([...CATEGORY_KEYS_EXPENSE, ...CATEGORY_KEYS_INCOME])
    .nullable()
    .catch(null),
  description: z.string().trim().max(200).nullable().catch(null),
  date: z.iso.date().nullable().catch(null),
  transcript: z.string().nullable().catch(null),
});

/** Calls the `extract-transaction` Edge Function, which holds the Gemini key. */
async function extract(
  supabase: SupabaseClient,
  kind: "receipt" | "voice",
  data: string,
  mimeType: string,
): Promise<ExtractedTransaction> {
  const response = await supabase.functions.invoke("extract-transaction", {
    body: {
      kind,
      data,
      mimeType,
      today: format(new Date(), "yyyy-MM-dd"),
    },
    timeout: REQUEST_TIMEOUT_MS,
  });
  if (response.error) throw response.error;

  const result = extractedSchema.parse(response.data);
  const type = kind === "receipt" ? "EXPENSE" : result.type;
  const matchesType =
    result.category !== null && CATEGORIES[result.category].type === type;

  return {
    ...result,
    type,
    category: matchesType ? result.category : null,
  };
}

export function extractTransactionFromReceipt(
  supabase: SupabaseClient,
  base64Image: string,
  mimeType: string,
) {
  return extract(supabase, "receipt", base64Image, mimeType);
}

export function extractTransactionFromVoice(
  supabase: SupabaseClient,
  base64Audio: string,
  mimeType: string,
) {
  return extract(supabase, "voice", base64Audio, mimeType);
}
