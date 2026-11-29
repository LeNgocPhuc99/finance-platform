import { Text, View } from "react-native";

import type { Budget } from "@/features/budget/types";
import { formatPrice } from "@/lib/format";

/** Read-only for now: editing arrives with the budget mutation. */
export function BudgetCard({
  budget,
  spent,
  currency,
}: {
  budget: Budget | null;
  spent: number;
  currency: string;
}) {
  const ratio = budget && budget.amount > 0 ? spent / budget.amount : 0;
  const barColor =
    ratio >= 1 ? "bg-brand-coral" : ratio >= 0.8 ? "bg-[#F7DC6F]" : "bg-brand-success";

  return (
    <View className="mb-[18px] rounded-[18px] border border-[#E8E6DF] bg-white p-4 dark:border-brand-surface-border dark:bg-brand-surface">
      <Text className="mb-2.5 text-sm font-medium text-[#1A1D26] dark:text-brand-text-primary">
        Monthly budget
      </Text>
      {budget ? (
        <>
          <Text className="mb-2 text-xs text-brand-text-secondary">
            {formatPrice(spent, currency)} of{" "}
            {formatPrice(budget.amount, currency)} spent
          </Text>
          <View className="h-2 overflow-hidden rounded-full bg-[#F0EEE7] dark:bg-brand-surface-border">
            <View
              className={`h-2 rounded-full ${barColor}`}
              style={{ width: `${Math.min(Math.round(ratio * 100), 100)}%` }}
            />
          </View>
        </>
      ) : (
        <Text className="text-xs text-brand-text-secondary">
          No monthly budget set yet
        </Text>
      )}
    </View>
  );
}
