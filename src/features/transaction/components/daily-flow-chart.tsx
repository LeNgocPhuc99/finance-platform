import { format, startOfMonth } from "date-fns";
import { Text, useColorScheme, useWindowDimensions, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";

import { dailyTotals } from "@/features/transaction/summary";
import type { Transaction } from "@/features/transaction/types";

const INCOME_COLOR = "#3DDC84";
const EXPENSE_COLOR = "#FF6B4A";
const BAR_WIDTH = 6;
const PAIR_GAP = 2;

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1">
      <View
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: color }}
      />
      <Text className="text-[10px] text-brand-text-secondary">{label}</Text>
    </View>
  );
}

/** Income and expense per day of the current month, up to today. */
export function DailyFlowChart({
  transactions,
}: {
  transactions: Transaction[];
}) {
  const isDark = useColorScheme() === "dark";
  const { width } = useWindowDimensions();
  const today = new Date();
  const days = dailyTotals(transactions, startOfMonth(today), today);

  if (days.every((d) => d.income === 0 && d.expense === 0)) return null;

  const data = days.flatMap(({ day, income, expense }) => [
    {
      value: income,
      frontColor: INCOME_COLOR,
      spacing: PAIR_GAP,
      label: format(day, "d"),
      labelWidth: BAR_WIDTH * 2 + PAIR_GAP,
    },
    { value: expense, frontColor: EXPENSE_COLOR },
  ]);
  const lineColor = isDark ? "#232838" : "#E8E6DF";

  return (
    <View className="mb-4 rounded-2xl border border-[#E8E6DF] bg-white p-4 dark:border-brand-surface-border dark:bg-brand-surface">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-xs font-medium text-[#1A1D26] dark:text-brand-text-primary">
          Daily income vs expense
        </Text>
        <View className="flex-row gap-3">
          <Legend color={INCOME_COLOR} label="Income" />
          <Legend color={EXPENSE_COLOR} label="Expense" />
        </View>
      </View>
      <BarChart
        data={data}
        // Screen width minus the list and card padding.
        width={width - 74}
        height={110}
        barWidth={BAR_WIDTH}
        spacing={8}
        initialSpacing={4}
        noOfSections={3}
        barBorderTopLeftRadius={3}
        barBorderTopRightRadius={3}
        hideYAxisText
        yAxisThickness={0}
        yAxisLabelWidth={0}
        xAxisColor={lineColor}
        rulesColor={lineColor}
        xAxisLabelTextStyle={{ color: "#8A8D96", fontSize: 8 }}
        scrollToEnd
      />
    </View>
  );
}
