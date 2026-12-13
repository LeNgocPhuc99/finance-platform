import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Text, TouchableOpacity, View } from "react-native";

type AiActionCardProps = {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle: string;
  colors: [string, string];
  onPress: () => void;
};

/** Gradient shortcut to one of the AI capture modes. */
export function AiActionCard({
  icon,
  title,
  subtitle,
  colors,
  onPress,
}: AiActionCardProps) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.85}
      onPress={onPress}
      className="flex-1"
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 16, padding: 14 }}
      >
        <View className="mb-2.5 h-9 w-9 items-center justify-center rounded-full bg-white/20">
          <Feather name={icon} size={17} color="#fff" />
        </View>
        <Text className="text-sm font-semibold text-white">{title}</Text>
        <Text className="mt-0.5 text-[11px] text-white/70">{subtitle}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}
