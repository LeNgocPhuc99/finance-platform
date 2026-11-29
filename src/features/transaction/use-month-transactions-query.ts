import { useUser } from "@clerk/expo";
import { useQuery } from "@tanstack/react-query";
import { addMonths, startOfMonth } from "date-fns";

import { getTransactionsBetween } from "@/features/transaction/api";
import { queryKeys } from "@/lib/query/keys";
import { useSupabase } from "@/providers/supabase-provider";

/** All transactions of the current month, in the device's time zone. */
export function useMonthTransactionsQuery() {
  const { user } = useUser();
  const supabase = useSupabase();
  const monthStart = startOfMonth(new Date());
  const from = monthStart.toISOString();
  const to = addMonths(monthStart, 1).toISOString();

  return useQuery({
    queryKey: queryKeys.monthTransactions(user?.id, from),
    queryFn: () => getTransactionsBetween(supabase, user!.id, from, to),
    enabled: !!user,
  });
}
