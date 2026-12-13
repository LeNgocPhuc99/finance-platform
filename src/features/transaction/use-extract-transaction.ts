import {
  extractTransactionFromReceipt,
  extractTransactionFromVoice,
} from "@/features/transaction/extract";
import { useSupabase } from "@/providers/supabase-provider";

/** The two AI readers, bound to the signed-in Supabase client. */
export function useExtractTransaction() {
  const supabase = useSupabase();

  return {
    fromReceipt: (base64: string, mimeType: string) =>
      extractTransactionFromReceipt(supabase, base64, mimeType),
    fromVoice: (base64: string, mimeType: string) =>
      extractTransactionFromVoice(supabase, base64, mimeType),
  };
}
