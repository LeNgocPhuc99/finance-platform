import { useUser } from "@clerk/expo";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createAccount, updateAccount } from "@/features/account/api";
import type { AccountInput } from "@/features/account/types";
import { queryKeys } from "@/lib/query/keys";
import { useSupabase } from "@/providers/supabase-provider";

/** Updates the account with `id`, or creates one when there is no id. */
export function useSaveAccount() {
  const { user } = useUser();
  const supabase = useSupabase();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, values }: { id?: string; values: AccountInput }) => {
      if (!user) throw new Error("Not signed in");
      return id
        ? updateAccount(supabase, user.id, id, values)
        : createAccount(supabase, user.id, values);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts(user?.id) }),
  });
}
