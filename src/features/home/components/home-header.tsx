import Feather from "@expo/vector-icons/Feather";
import { useUser } from "@clerk/expo";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";

import { formatPrice, getGreeting } from "@/lib/format";

const QUICK_ACTIONS = [
  {
    action: "scan",
    label: "AI Receipt Scan",
    color: "#1A85FF",
    icon: "camera",
  },
  {
    action: "voice",
    label: "Voice Entry",
    color: "#FF6B4A",
    icon: "mic",
  },
  {
    action: "manual",
    label: "Add Manually",
    color: "#3DDC84",
    icon: "plus",
  },
] as const;

type HomeHeaderProps = {
  /** null while unknown, so a failed load never shows a fake zero. */
  totalBalance: number | null;
  monthIncome: number | null;
  monthExpense: number | null;
  currency: string;
};

/** Dark hero: greeting, totals and quick actions. Dark in both themes. */
export function HomeHeader({
  totalBalance,
  monthIncome,
  monthExpense,
  currency,
}: HomeHeaderProps) {
  const { user } = useUser();
  const router = useRouter();
  const money = (value: number | null) =>
    value === null ? "—" : formatPrice(value, currency);

  return (
    <View className="rounded-b-[28px] bg-brand-bg px-5 pb-[22px] pt-5">
      <View className="mb-[22px] flex-row items-center justify-between">
        <Image
          source={require("@/assets/images/welth-light.png")}
          style={{ width: 80, height: 37 }}
          contentFit="contain"
          accessibilityLabel="Welth"
        />
        <View className="flex-row items-center gap-2.5">
          <View className="items-end">
            <Text className="text-xs text-brand-text-secondary">
              {getGreeting()}
            </Text>
            <Text className="text-base font-medium text-brand-text-primary">
              {user?.firstName ?? "there"}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Profile"
            onPress={() => router.push("/profile")}
            className="h-[38px] w-[38px] items-center justify-center overflow-hidden rounded-full bg-[#1A1D26]"
          >
            {user?.hasImage ? (
              <Image
                source={{ uri: user.imageUrl }}
                style={{ width: 38, height: 38 }}
                contentFit="cover"
              />
            ) : (
              <Feather name="user" size={18} color="#8A8D96" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View className="mb-[22px]">
        <Text className="mb-1.5 text-xs text-brand-text-secondary">
          Total balance
        </Text>
        <Text
          className="text-[38px] font-medium tracking-tight text-brand-text-primary"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {money(totalBalance)}
        </Text>
        <View className="mt-2.5 flex-row gap-3.5">
          <View className="flex-row items-center gap-1.5">
            <Feather name="arrow-up-right" size={14} color="#3DDC84" />
            <Text className="text-[13px] text-brand-success">
              {money(monthIncome)}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Feather name="arrow-down-right" size={14} color="#FF6B4A" />
            <Text className="text-[13px] text-brand-coral">
              {money(monthExpense)}
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-row gap-2.5">
        {QUICK_ACTIONS.map((item) => (
          <TouchableOpacity
            key={item.action}
            accessibilityRole="button"
            activeOpacity={0.75}
            onPress={() =>
              router.push({
                pathname: "/add-transaction",
                params: { action: item.action },
              })
            }
            className="flex-1 items-center gap-2 rounded-2xl border border-brand-surface-border bg-brand-surface py-4"
          >
            <View
              className="h-9 w-9 items-center justify-center rounded-full"
              style={{ backgroundColor: `${item.color}26` }}
            >
              <Feather name={item.icon} size={17} color={item.color} />
            </View>
            <Text className="text-center text-[11px] font-medium text-[#B8BAC2]">
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
