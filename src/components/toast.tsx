import Feather from "@expo/vector-icons/Feather";
import { Text, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type ToastType = "success" | "error";

type ToastProps = {
  message: string;
  type: ToastType;
};

const ICON: Record<ToastType, keyof typeof Feather.glyphMap> = {
  success: "check-circle",
  error: "alert-circle",
};

const ICON_COLOR: Record<ToastType, string> = {
  success: "#2ECC8F",
  error: "#FF6B4A",
};

/** Banner that slides in under the status bar. Render one at a time. */
export function Toast({ message, type }: ToastProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0 px-4"
      style={{ top: insets.top + 8 }}
    >
      <Animated.View
        entering={FadeInUp.duration(200)}
        exiting={FadeOutUp.duration(200)}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        className="flex-row items-center gap-3 rounded-2xl border border-[#E8E6DF] bg-white px-4 py-3 shadow-lg dark:border-brand-surface-border dark:bg-brand-surface"
      >
        <Feather name={ICON[type]} size={20} color={ICON_COLOR[type]} />
        <Text
          className="flex-1 text-sm font-medium text-[#1A1D26] dark:text-brand-text-primary"
          numberOfLines={2}
        >
          {message}
        </Text>
      </Animated.View>
    </View>
  );
}
