import { Text, useColorScheme, View } from "react-native";
import { PieChart } from "react-native-gifted-charts";

import type { CategoryTotal } from "@/features/transaction/summary";
import { formatPrice } from "@/lib/format";

const LEGEND_LIMIT = 6;

export function ExpenseBreakdownCard({
  breakdown,
  currency,
}: {
  breakdown: CategoryTotal[];
  currency: string;
}) {
  // The donut hole must match the card background in both themes.
  const holeColor = useColorScheme() === "dark" ? "#141822" : "#ffffff";

  // Group the tail so the legend always adds up to the chart.
  const shown =
    breakdown.length > LEGEND_LIMIT
      ? breakdown.slice(0, LEGEND_LIMIT - 1)
      : breakdown;
  const rest = breakdown.slice(shown.length);
  const rows = shown.map((item) => ({
    key: item.category as string,
    label: item.label,
    color: item.color,
    value: item.amount,
  }));
  if (rest.length > 0) {
    rows.push({
      key: "rest",
      label: `${rest.length} more`,
      color: "#BDC3C7",
      value: rest.reduce((sum, item) => sum + item.amount, 0),
    });
  }

  return (
    <View className="mb-[18px] rounded-[18px] border border-[#E8E6DF] bg-white p-4 dark:border-brand-surface-border dark:bg-brand-surface">
      <Text className="mb-3 text-sm font-medium text-[#1A1D26] dark:text-brand-text-primary">
        Expense breakdown (this month)
      </Text>
      <View className="flex-row items-center">
        <PieChart
          data={rows.map((row) => ({ value: row.value, color: row.color }))}
          donut
          radius={60}
          innerRadius={38}
          innerCircleColor={holeColor}
        />
        <View className="ml-4 flex-1 gap-1.5">
          {rows.map((row) => (
            <View
              key={row.key}
              className="flex-row items-center justify-between gap-2"
            >
              <View className="flex-1 flex-row items-center gap-1.5">
                <View
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: row.color }}
                />
                <Text
                  className="flex-1 text-[11px] text-brand-text-secondary"
                  numberOfLines={1}
                >
                  {row.label}
                </Text>
              </View>
              <Text className="text-[11px] font-medium text-[#1A1D26] dark:text-brand-text-primary">
                {formatPrice(row.value, currency)}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
