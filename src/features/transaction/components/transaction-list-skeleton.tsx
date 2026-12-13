import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

const BONE = "rounded-full bg-[#E8E6DF] dark:bg-brand-surface-border";

/** Pulsing placeholders shaped like `TransactionRow`. */
export function TransactionListSkeleton({ rows = 5 }: { rows?: number }) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.4, { duration: 650 }), -1, true);
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={style}
      accessible
      accessibilityLabel="Loading transactions"
    >
      {Array.from({ length: rows }, (_, index) => (
        <View
          key={index}
          className="mb-2.5 flex-row items-center rounded-2xl border border-[#E8E6DF] bg-white py-3.5 pl-3 pr-3.5 dark:border-brand-surface-border dark:bg-brand-surface"
        >
          <View className={`mr-3 h-10 w-10 ${BONE}`} />
          <View className="flex-1 gap-2">
            <View className={`h-3 w-3/5 ${BONE}`} />
            <View className={`h-2.5 w-2/5 ${BONE}`} />
          </View>
          <View className={`ml-2 h-3 w-16 ${BONE}`} />
        </View>
      ))}
    </Animated.View>
  );
}
