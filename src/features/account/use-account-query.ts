import { useUser } from "@clerk/expo";
import { useQuery } from "@tanstack/react-query";

import { useSupabase } from "@/providers/supabase-provider";

import { queryKeys } from "@/lib/query/keys";
import { getAccounts } from "./api";

export function useAccountQuery() {
  const { user } = useUser();
  const supabase = useSupabase();

  return useQuery({
    queryKey: queryKeys.accounts(user?.id),
    queryFn: () => getAccounts(supabase, user!.id),
    enabled: !!user,
  });
}
