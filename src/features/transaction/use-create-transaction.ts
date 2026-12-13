import { useUser } from "@clerk/expo";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createTransaction } from "@/features/transaction/api";
import type { TransactionFormValues } from "@/features/transaction/schema";
import type { InputMethod } from "@/features/transaction/types";
import { parseAmount } from "@/lib/amount";
import { queryKeys } from "@/lib/query/keys";
import { useSupabase } from "@/providers/supabase-provider";

type CreateTransactionInput = {
  values: TransactionFormValues;
  inputMethod: InputMethod;
  voiceTranscript: string | null;
};

/** Saves a form that passed `transactionSchema`. */
export function useCreateTransaction() {
  const { user } = useUser();
  const supabase = useSupabase();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      values,
      inputMethod,
      voiceTranscript,
    }: CreateTransactionInput) => {
      if (!user) throw new Error("Not signed in");
      return createTransaction(supabase, {
        user_id: user.id,
        account_id: values.accountId,
        type: values.type,
        amount: parseAmount(values.amount),
        category: values.category,
        description: values.description || null,
        date: values.date.toISOString(),
        input_method: inputMethod,
        voice_transcript: inputMethod === "VOICE" ? voiceTranscript : null,
      });
    },
    onSuccess: () => {
      // Lists and month totals (chart, budget progress) share this prefix.
      queryClient.invalidateQueries({
        queryKey: queryKeys.allTransactions(user?.id),
      });
      // The DB trigger moved the account balance.
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts(user?.id) });
    },
  });
}
