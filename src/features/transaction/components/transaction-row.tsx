import Feather from "@expo/vector-icons/Feather";
import { format } from "date-fns";
import { useRef } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import Swipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";

import { getCategoryConfig } from "@/constants/categories";
import type { InputMethod, Transaction } from "@/features/transaction/types";
import { formatPrice } from "@/lib/format";

const INPUT_METHOD_ICON: Record<InputMethod, keyof typeof Feather.glyphMap> = {
  MANUAL: "edit-3",
  RECEIPT_SCAN: "camera",
  VOICE: "mic",
};

type TransactionRowProps = {
  transaction: Transaction;
  currency: string;
  /** Opens the transaction (e.g. edit). Row is not pressable when omitted. */
  onPress?: (transaction: Transaction) => void;
  /** Enables swipe-left-to-delete. The row closes itself after the tap. */
  onDelete?: (transaction: Transaction) => void;
};

export function TransactionRow({
  transaction,
  currency,
  onPress,
  onDelete,
}: TransactionRowProps) {
  const swipeableRef = useRef<SwipeableMethods>(null);
  const category = getCategoryConfig(transaction.category);
  const isIncome = transaction.type === "INCOME";

  const row = (
    <TouchableOpacity
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
      onPress={() => onPress?.(transaction)}
      accessibilityRole={onPress ? "button" : undefined}
      className="flex-row items-center rounded-2xl border border-[#E8E6DF] bg-white py-3.5 pl-3 pr-3.5 dark:border-brand-surface-border dark:bg-brand-surface"
      style={{ borderLeftWidth: 3, borderLeftColor: category.color }}
    >
      <View
        className="mr-3 h-10 w-10 items-center justify-center rounded-full"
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
        <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
          <Feather
            name={INPUT_METHOD_ICON[transaction.inputMethod] ?? "edit-3"}
            size={11}
            color="#8A8D96"
          />
          <View
            className="rounded-full px-1.5 py-0.5"
            style={{ backgroundColor: `${category.color}1A` }}
          >
            <Text
              className="text-[10px] font-medium"
              style={{ color: category.color }}
            >
              {category.label}
            </Text>
          </View>
          <Text className="text-[11px] text-brand-text-secondary">
            {format(new Date(transaction.date), "d MMM")}
          </Text>
          {transaction.isFlagged ? (
            <View className="flex-row items-center gap-1">
              <Feather name="alert-triangle" size={11} color="#FF6B4A" />
              <Text className="text-[11px] text-brand-coral">Flagged</Text>
            </View>
          ) : null}
        </View>
      </View>

      <Text
        className={`ml-2 text-sm font-medium ${isIncome ? "text-brand-success" : "text-brand-coral"}`}
      >
        {isIncome ? "+" : "-"}
        {formatPrice(transaction.amount, currency)}
      </Text>
    </TouchableOpacity>
  );

  if (!onDelete) {
    return <View className="mb-2.5">{row}</View>;
  }

  return (
    <View className="mb-2.5">
      <Swipeable
        ref={swipeableRef}
        overshootRight={false}
        friction={2}
        renderRightActions={(progress) => (
          <DeleteAction
            progress={progress}
            onPress={() => {
              swipeableRef.current?.close();
              onDelete(transaction);
            }}
          />
        )}
      >
        {row}
      </Swipeable>
    </View>
  );
}

/**
 * Invisible until the row is dragged. At rest the action sits behind the
 * row and would otherwise bleed through its rounded corners.
 */
function DeleteAction({
  progress,
  onPress,
}: {
  progress: SharedValue<number>;
  onPress: () => void;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: progress.value > 0.02 ? 1 : 0,
  }));

  return (
    <Animated.View style={style} className="ml-2 w-16">
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Delete transaction"
        onPress={onPress}
        className="flex-1 items-center justify-center rounded-2xl bg-brand-coral"
      >
        <Feather name="trash-2" size={18} color="#fff" />
      </TouchableOpacity>
    </Animated.View>
  );
}
