import { useUser } from "@clerk/expo";
import { useMutation } from "@tanstack/react-query";
import { addDays, startOfDay, subDays } from "date-fns";

import { getTransactionsBetween } from "@/features/transaction/api";
import {
  EXPORT_WINDOW_DAYS,
  shareTransactionsCsv,
} from "@/features/transaction/export";
import type { TransactionFilters } from "@/features/transaction/types";
import { useSupabase } from "@/providers/supabase-provider";

/**
 * Exports the last 30 days that match the type/account filters. The rows are
 * fetched here because the list on screen is paginated.
 * Resolves with the number of exported rows (0 = nothing was shared).
 */
export function useExportTransactions() {
  const { user } = useUser();
  const supabase = useSupabase();

  return useMutation({
    mutationFn: async ({ type, accountId }: TransactionFilters) => {
      if (!user) throw new Error("Not signed in");

      const today = startOfDay(new Date());
      const rows = await getTransactionsBetween(
        supabase,
        user.id,
        subDays(today, EXPORT_WINDOW_DAYS).toISOString(),
        addDays(today, 1).toISOString(),
      );
      const matching = rows.filter(
        (tx) =>
          (!type || tx.type === type) &&
          (!accountId || tx.accountId === accountId),
      );

      if (matching.length > 0) await shareTransactionsCsv(matching);
      return matching.length;
    },
  });
}
