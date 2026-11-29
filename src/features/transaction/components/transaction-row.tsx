import { format } from "date-fns";
import { Text, View } from "react-native";

import { getCategoryConfig } from "@/constants/categories";
import type { Transaction } from "@/features/transaction/types";
import { formatPrice } from "@/lib/format";

export function TransactionRow({
  transaction,
  currency,
}: {
  transaction: Transaction;
  currency: string;
}) {
  const category = getCategoryConfig(transaction.category);
  const isIncome = transaction.type === "INCOME";

  return (
    <View className="mb-2 flex-row items-center gap-3 rounded-2xl border border-[#E8E6DF] bg-white p-3 dark:border-brand-surface-border dark:bg-brand-surface">
      <View
        className="h-10 w-10 items-center justify-center rounded-full"
        style={{ backgroundColor: `${category.color}26` }}
      >
        <Text className="text-lg">{category.icon}</Text>
      </View>
      <View className="flex-1">
        <Text
          className="text-sm font-medium text-[#1A1D26] dark:text-brand-text-primary"
          numberOfLines={1}
        >
          {transaction.description || category.label}
        </Text>
        <Text className="text-xs text-brand-text-secondary">
          {category.label} · {format(new Date(transaction.date), "d MMM")}
        </Text>
      </View>
      <Text
        className={`text-sm font-medium ${isIncome ? "text-brand-success" : "text-brand-coral"}`}
      >
        {isIncome ? "+" : "-"}
        {formatPrice(transaction.amount, currency)}
      </Text>
    </View>
  );
}
