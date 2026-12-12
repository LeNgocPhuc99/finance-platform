import { useUser } from "@clerk/expo";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";

import {
  getTransactions,
  TRANSACTIONS_PAGE_SIZE,
} from "@/features/transaction/api";
import type { TransactionFilters } from "@/features/transaction/types";
import { queryKeys } from "@/lib/query/keys";
import { useSupabase } from "@/providers/supabase-provider";

/** `data` is a flat list; call `fetchNextPage()` to load more. */
export function useTransactionsQuery(filters: TransactionFilters = {}) {
  const { user } = useUser();
  const supabase = useSupabase();

  return useInfiniteQuery({
    queryKey: queryKeys.transactions(user?.id, filters),
    queryFn: ({ pageParam }) =>
      getTransactions(supabase, user!.id, filters, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === TRANSACTIONS_PAGE_SIZE ? allPages.length : undefined,
    select: (data) => data.pages.flat(),
    // Keep the old rows on screen while a new filter or search loads.
    placeholderData: keepPreviousData,
    enabled: !!user,
  });
}
