import { useUser } from "@clerk/expo";
import { useMutation } from "@tanstack/react-query";

import { updateCurrency } from "@/features/user/api";
import { useUserStore } from "@/features/user/store";
import { useSupabase } from "@/providers/supabase-provider";

/** `mutateAsync(code)` saves the currency, then updates the store. */
export function useUpdateCurrency() {
  const { user } = useUser();
  const supabase = useSupabase();
  const setCurrency = useUserStore((state) => state.setCurrency);

  return useMutation({
    mutationFn: (currency: string) => {
      if (!user) throw new Error("Not signed in");
      return updateCurrency(supabase, user.id, currency);
    },
    onSuccess: (_data, currency) => setCurrency(currency),
  });
}
