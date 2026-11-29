import { useAuth } from "@clerk/expo";
import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";

import { useUserSync } from "@/features/user/use-user-sync";
import { useAppFocusRefetch, useClearCacheOnSignOut } from "@/lib/query/native";
import { useUserStore } from "@/features/user/store";

export default function RootGroupLayout() {
  const { signOut } = useAuth();
  const [minLoadDone, setMinLoadDone] = useState(false);
  const needsOnboarding = useUserStore((state) => state.needsOnboarding);
  const syncError = useUserStore((state) => state.syncError);
  const retrySync = useUserStore((state) => state.retrySync);

  useUserSync();
  useAppFocusRefetch();
  useClearCacheOnSignOut();

  useEffect(() => {
    const t = setTimeout(() => setMinLoadDone(true), 1500);
    return () => clearTimeout(t);
  }, []);

  // The first sync failed: offer a way out instead of spinning forever.
  if (needsOnboarding === null && syncError) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-brand-body px-6 dark:bg-brand-bg">
        <Text className="text-center text-base text-[#1A1D26] dark:text-brand-text-primary">
          {syncError}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={retrySync}
          className="w-full items-center rounded-xl bg-brand-blue py-4"
        >
          <Text className="text-base font-semibold text-white">Try again</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => signOut()}
          className="py-2"
        >
          <Text className="text-sm text-brand-blue">Sign out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!minLoadDone || needsOnboarding === null) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-body dark:bg-brand-bg">
        <ActivityIndicator size="large" color="#1A85FF" />
      </View>
    );
  }

  // Guards work in both directions: finishing onboarding switches to the tabs.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={needsOnboarding}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={!needsOnboarding}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="add-transaction"
          options={{ presentation: "modal" }}
        />
      </Stack.Protected>
    </Stack>
  );
}
