import Feather from "@expo/vector-icons/Feather";
import { Text, TouchableOpacity, View } from "react-native";

import type { Budget } from "@/features/budget/types";
import { formatPrice } from "@/lib/format";

/** Tap to edit the budget. */
export function BudgetCard({
  budget,
  spent,
  currency,
  onPress,
}: {
  budget: Budget | null;
  spent: number;
  currency: string;
  onPress: () => void;
}) {
  const ratio = budget && budget.amount > 0 ? spent / budget.amount : 0;
  const barColor =
    ratio >= 1 ? "bg-brand-coral" : ratio >= 0.8 ? "bg-[#F7DC6F]" : "bg-brand-success";

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={budget ? "Edit monthly budget" : "Set monthly budget"}
      activeOpacity={0.85}
      onPress={onPress}
      className="mb-[18px] rounded-[18px] border border-[#E8E6DF] bg-white p-4 dark:border-brand-surface-border dark:bg-brand-surface"
    >
      <View className="mb-2.5 flex-row items-center justify-between">
        <Text className="text-sm font-medium text-[#1A1D26] dark:text-brand-text-primary">
          Monthly budget
        </Text>
        <Feather name="edit-2" size={13} color="#8A8D96" />
      </View>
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
          Tap to set a monthly spending budget
        </Text>
      )}
    </TouchableOpacity>
  );
}
