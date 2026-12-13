import { useUser } from "@clerk/expo";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { setDefaultAccount } from "@/features/account/api";
import { queryKeys } from "@/lib/query/keys";
import { useSupabase } from "@/providers/supabase-provider";

/** `mutate(accountId)` makes that account the only default. */
export function useSetDefaultAccount() {
  const { user } = useUser();
  const supabase = useSupabase();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (accountId: string) => setDefaultAccount(supabase, accountId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts(user?.id) }),
  });
}
