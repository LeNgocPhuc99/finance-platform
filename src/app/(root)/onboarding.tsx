import { zodResolver } from "@hookform/resolvers/zod";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  ALL_CURRENCIES,
  CurrencyPicker,
} from "@/components/currency-picker";
import {
  onboardingSchema,
  parseAmount,
  type OnboardingFormValues,
} from "@/features/onboarding/schema";
import { useCompleteOnboarding } from "@/features/onboarding/use-complete-onboarding";

const DEFAULT_CURRENCY =
  ALL_CURRENCIES.find((c) => c.code === "USD") ?? ALL_CURRENCIES[0];

export default function OnboardingScreen() {
  const completeOnboarding = useCompleteOnboarding();
  const scheme = useColorScheme();

  const {
    control,
    handleSubmit,
    formState: { errors: formErrors, isSubmitting },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    mode: "onTouched",
    defaultValues: { startingBalance: "" },
  });

  const [selectedCurrency, setSelectedCurrency] = useState(DEFAULT_CURRENCY);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saveError, setSaveError] = useState("");

  const handleSave = async ({ startingBalance }: OnboardingFormValues) => {
    setSaveError("");

    try {
      await completeOnboarding({
        currency: selectedCurrency.code,
        startingBalance: parseAmount(startingBalance),
      });
    } catch (error) {
      console.error("Onboarding failed:", error);
      setSaveError("Something went wrong. Please try again.");
    }
  };

  return (
    <View className="flex-1 bg-brand-body dark:bg-brand-bg">
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
          >
            <View className="-mt-16 px-6">
              <Image
                source={
                  scheme === "dark"
                    ? require("@/assets/images/welth-light.png")
                    : require("@/assets/images/welth.png")
                }
                className="mb-10 h-14 w-32"
                resizeMode="contain"
                accessibilityLabel="Welth"
              />
              <Text className="mb-2 text-3xl font-bold text-[#1A1D26] dark:text-brand-text-primary">
                Let&apos;s get you set up
              </Text>
              <Text className="mb-10 text-base text-brand-text-muted">
                A couple of quick details to personalise your experience.
              </Text>

              <Text className="mb-1.5 text-sm font-medium text-[#1A1D26] dark:text-brand-text-primary">
                Starting balance
              </Text>
              <View className="flex-row items-center rounded-xl border border-[#E8E6DF] bg-white px-5 dark:border-brand-surface-border dark:bg-brand-surface">
                <Text className="mr-2 text-base text-brand-text-secondary">
                  {selectedCurrency.symbol}
                </Text>
                <Controller
                  control={control}
                  name="startingBalance"
                  render={({ field }) => (
                    <TextInput
                      value={field.value}
                      onChangeText={(value) => {
                        setSaveError("");
                        field.onChange(value);
                      }}
                      onBlur={field.onBlur}
                      placeholder="e.g. 50000"
                      placeholderTextColor="#8A8D96"
                      keyboardType="decimal-pad"
                      returnKeyType="done"
                      accessibilityLabel="Starting balance"
                      className="flex-1 py-3.5 text-base text-[#1A1D26] dark:text-brand-text-primary"
                    />
                  )}
                />
              </View>
              {formErrors.startingBalance ? (
                <Text className="mt-2 text-sm text-brand-coral">
                  {formErrors.startingBalance.message}
                </Text>
              ) : null}

              <Text className="mb-1.5 mt-5 text-sm font-medium text-[#1A1D26] dark:text-brand-text-primary">
                Currency
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setPickerOpen(true)}
                className="mb-6 flex-row items-center justify-between rounded-xl border border-[#E8E6DF] bg-white px-5 py-3.5 dark:border-brand-surface-border dark:bg-brand-surface"
              >
                <Text
                  className="mr-3 flex-1 text-base text-[#1A1D26] dark:text-brand-text-primary"
                  numberOfLines={1}
                >
                  {selectedCurrency.symbol} {selectedCurrency.code} —{" "}
                  {selectedCurrency.name}
                </Text>
                <SymbolView
                  name={{
                    ios: "chevron.down",
                    android: "keyboard_arrow_down",
                    web: "keyboard_arrow_down",
                  }}
                  size={18}
                  tintColor="#8A8D96"
                />
              </TouchableOpacity>

              {saveError ? (
                <Text className="mb-4 text-sm text-brand-coral">
                  {saveError}
                </Text>
              ) : null}

              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => handleSubmit(handleSave)()}
                disabled={isSubmitting}
                className={`items-center rounded-xl bg-brand-blue py-4 ${isSubmitting ? "opacity-50" : ""}`}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-base font-semibold text-white">
                    Get started
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <CurrencyPicker
        visible={pickerOpen}
        selectedCode={selectedCurrency.code}
        onSelect={(currency) => {
          setSelectedCurrency(currency);
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}
