import { zodResolver } from "@hookform/resolvers/zod";
import { Feather } from "@expo/vector-icons";
import { parseISO, set } from "date-fns";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from "@/constants/categories";
import { AI_GRADIENT, AI_GRADIENT_REVERSE, COLORS } from "@/constants/theme";
import { useAccountQuery } from "@/features/account/use-account-query";
import { AiActionCard } from "@/features/transaction/components/ai-action-card";
import { DateField } from "@/features/transaction/components/date-field";
import { OptionPills } from "@/features/transaction/components/option-pills";
import { ReceiptScannerModal } from "@/features/transaction/components/receipt-scanner-modal";
import { VoiceRecorderModal } from "@/features/transaction/components/voice-recorder-modal";
import {
  transactionSchema,
  type TransactionFormValues,
} from "@/features/transaction/schema";
import type {
  ExtractedTransaction,
  InputMethod,
  TransactionType,
} from "@/features/transaction/types";
import { useCreateTransaction } from "@/features/transaction/use-create-transaction";
import { useExtractTransaction } from "@/features/transaction/use-extract-transaction";
import { useToast } from "@/providers/toast-provider";

const TYPE_OPTIONS: { key: TransactionType; label: string }[] = [
  { key: "EXPENSE", label: "Expense" },
  { key: "INCOME", label: "Income" },
];

const CATEGORIES_BY_TYPE = {
  EXPENSE: EXPENSE_CATEGORIES,
  INCOME: INCOME_CATEGORIES,
};

const DEFAULT_CATEGORY = {
  EXPENSE: "food",
  INCOME: "salary",
} as const;

const emptyForm = (accountId: string): TransactionFormValues => ({
  type: "EXPENSE",
  amount: "",
  category: DEFAULT_CATEGORY.EXPENSE,
  accountId,
  description: "",
  date: new Date(),
});

/** An extracted yyyy-MM-dd day at the current time, or now if unusable. */
function extractedDate(day: string | null) {
  const now = new Date();
  if (!day) return now;

  // `parseISO` reads a plain date as local time; `new Date` would read UTC.
  const parsed = parseISO(day);
  if (parsed > now) return now;

  return set(parsed, { hours: now.getHours(), minutes: now.getMinutes() });
}

const LABEL_CLASS =
  "mb-1.5 text-xs font-medium text-brand-bg dark:text-brand-text-primary";
const INPUT_CLASS =
  "rounded-xl border border-[#E8E6DF] bg-white pl-4 pr-4 py-3.5 text-sm text-brand-bg dark:border-brand-surface-border dark:bg-brand-surface dark:text-brand-text-primary";
const ERROR_CLASS = "mt-1.5 text-xs text-brand-coral";

export default function AddTransactionScreen() {
  const params = useLocalSearchParams<{ action?: string }>();
  const toast = useToast();
  const accountsQuery = useAccountQuery();
  const accounts = accountsQuery.data ?? [];
  const { mutateAsync: createTransaction, isPending: saving } =
    useCreateTransaction();
  const { fromReceipt } = useExtractTransaction();

  const [saveError, setSaveError] = useState("");
  const [inputMethod, setInputMethod] = useState<InputMethod>("MANUAL");
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  // The home screen shortcuts open straight into a capture mode.
  const [scannerOpen, setScannerOpen] = useState(params.action === "scan");
  const [voiceOpen, setVoiceOpen] = useState(params.action === "voice");

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    mode: "onTouched",
    defaultValues: emptyForm(""),
  });

  const [type, category, accountId, date] = useWatch({
    control,
    name: ["type", "category", "accountId", "date"],
  });

  // Picks the default account once; a later refetch must not touch the form.
  const defaultAccountId = (
    accountsQuery.data?.find((account) => account.isDefault) ??
    accountsQuery.data?.[0]
  )?.id;
  useEffect(() => {
    if (defaultAccountId && !getValues("accountId")) {
      setValue("accountId", defaultAccountId);
    }
  }, [defaultAccountId, getValues, setValue]);

  const changeType = (next: TransactionType) => {
    if (next === type) return;
    setValue("type", next);
    setValue("category", DEFAULT_CATEGORY[next], { shouldValidate: true });
  };

  /** Replaces the form with what the AI read, keeping the chosen account. */
  const applyExtraction = (result: ExtractedTransaction) => {
    const nextType = result.type ?? getValues("type");

    setSaveError("");
    reset({
      type: nextType,
      amount:
        result.amount === null ? "" : String(Number(result.amount.toFixed(2))),
      category: result.category ?? DEFAULT_CATEGORY[nextType],
      accountId: getValues("accountId"),
      description: result.description ?? "",
      date: extractedDate(result.date),
    });

    const missing = [
      result.amount === null && "amount",
      result.category === null && "category",
    ].filter(Boolean);
    if (missing.length > 0) {
      Alert.alert(
        "Review before saving",
        `Couldn't confidently read the ${missing.join(" and ")}. Please check it.`,
      );
    }
  };

  const handleReceiptCaptured = async (base64: string, mimeType: string) => {
    setScannerOpen(false);
    setScanning(true);
    try {
      const result = await fromReceipt(base64, mimeType);
      applyExtraction(result);
      setInputMethod("RECEIPT_SCAN");
      setVoiceTranscript(null);
    } catch (error) {
      console.error("Receipt scan failed:", error);
      Alert.alert(
        "Error",
        "Couldn't read that receipt. Try again or enter it manually.",
      );
    }
    setScanning(false);
  };

  const handleVoiceExtracted = (result: ExtractedTransaction) => {
    applyExtraction(result);
    setVoiceTranscript(result.transcript);
    setInputMethod("VOICE");
  };

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/transactions");
  };

  const onSubmit = async (values: TransactionFormValues) => {
    setSaveError("");
    try {
      await createTransaction({ values, inputMethod, voiceTranscript });
    } catch (error) {
      console.error("Error saving transaction:", error);
      setSaveError("Something went wrong. Please try again.");
      return;
    }
    toast.success("Transaction saved");
    close();
  };

  // Classes go on a View: className on SafeAreaView is not applied here.
  return (
    <View className="flex-1 bg-brand-body dark:bg-brand-bg">
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <View className="flex-row items-center justify-between px-5 pb-2 pt-3">
          <Text
            accessibilityRole="header"
            className="text-xl font-semibold text-brand-bg dark:text-brand-text-primary"
          >
            Add transaction
          </Text>
          <TouchableOpacity accessibilityRole="button" onPress={close}>
            <Text className="text-sm text-brand-blue">Cancel</Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView behavior="padding" className="flex-1">
          {accountsQuery.isPending ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator color={COLORS.brandBlue} />
            </View>
          ) : accounts.length === 0 ? (
            <View className="flex-1 items-center justify-center px-10">
              <Feather name="alert-circle" size={32} color={COLORS.coral} />
              <Text className="mt-3 text-center text-sm text-brand-text-muted dark:text-brand-text-secondary">
                {accountsQuery.isError
                  ? "Couldn't load your accounts."
                  : "You need an account before adding a transaction."}
              </Text>
              {accountsQuery.isError ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => accountsQuery.refetch()}
                  className="mt-5 rounded-xl bg-brand-blue px-6 py-3.5"
                >
                  <Text className="text-sm font-semibold text-white">
                    Try again
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingBottom: 100,
              }}
            >
              {/* AI capture shortcuts */}
              <View className="mb-4 flex-row gap-2.5">
                <AiActionCard
                  icon="camera"
                  title="Scan receipt"
                  subtitle="Snap a photo"
                  colors={AI_GRADIENT}
                  onPress={() => setScannerOpen(true)}
                />
                <AiActionCard
                  icon="mic"
                  title="Voice log"
                  subtitle="Just say it"
                  colors={AI_GRADIENT_REVERSE}
                  onPress={() => setVoiceOpen(true)}
                />
              </View>

              {/* Type toggle */}
              <View className="mb-4 flex-row rounded-xl border border-[#E8E6DF] bg-white p-1 dark:border-brand-surface-border dark:bg-brand-surface">
                {TYPE_OPTIONS.map((option) => {
                  const selected = option.key === type;
                  return (
                    <TouchableOpacity
                      key={option.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => changeType(option.key)}
                      className={`flex-1 items-center rounded-lg py-2 ${selected ? "bg-brand-bg dark:bg-brand-blue" : ""}`}
                    >
                      <Text
                        className={`text-xs font-medium ${selected ? "text-white" : "text-brand-text-secondary"}`}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Amount */}
              <Text className={LABEL_CLASS}>Amount</Text>
              <Controller
                control={control}
                name="amount"
                render={({ field }) => (
                  <TextInput
                    value={field.value}
                    onChangeText={(value) => {
                      setSaveError("");
                      field.onChange(value);
                    }}
                    onBlur={field.onBlur}
                    placeholder="0"
                    placeholderTextColor={COLORS.placeholder}
                    keyboardType="decimal-pad"
                    accessibilityLabel="Amount"
                    className={INPUT_CLASS}
                  />
                )}
              />
              {errors.amount ? (
                <Text className={ERROR_CLASS}>{errors.amount.message}</Text>
              ) : null}
              <View className="mb-4" />

              {/* Category */}
              <Text className={LABEL_CLASS}>Category</Text>
              <OptionPills
                options={CATEGORIES_BY_TYPE[type]}
                value={category}
                onChange={(key) =>
                  setValue("category", key, { shouldValidate: true })
                }
              />
              {errors.category ? (
                <Text className={ERROR_CLASS}>{errors.category.message}</Text>
              ) : null}
              <View className="mb-4" />

              {/* Account */}
              <Text className={LABEL_CLASS}>Account</Text>
              <OptionPills
                options={accounts.map((account) => ({
                  key: account.id,
                  label: account.name,
                }))}
                value={accountId}
                onChange={(key) =>
                  setValue("accountId", key, { shouldValidate: true })
                }
              />
              {errors.accountId ? (
                <Text className={ERROR_CLASS}>{errors.accountId.message}</Text>
              ) : null}
              <View className="mb-4" />

              {/* Date */}
              <Text className={LABEL_CLASS}>Date</Text>
              <DateField
                value={date}
                maximumDate={new Date()}
                onChange={(next) =>
                  setValue("date", next, { shouldValidate: true })
                }
              />
              {errors.date ? (
                <Text className={ERROR_CLASS}>{errors.date.message}</Text>
              ) : null}
              <View className="mb-4" />

              {/* Description */}
              <Text className={LABEL_CLASS}>Description (optional)</Text>
              <Controller
                control={control}
                name="description"
                render={({ field }) => (
                  <TextInput
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="e.g. Swiggy order"
                    placeholderTextColor={COLORS.placeholder}
                    accessibilityLabel="Description"
                    className={INPUT_CLASS}
                  />
                )}
              />
              {errors.description ? (
                <Text className={ERROR_CLASS}>{errors.description.message}</Text>
              ) : null}
              <View className="mb-4" />

              {saveError ? (
                <Text className="mb-4 text-xs text-brand-coral">{saveError}</Text>
              ) : null}

              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => handleSubmit(onSubmit)()}
                disabled={saving}
                activeOpacity={0.85}
                className={`mb-2 items-center rounded-xl bg-brand-bg py-4 dark:bg-brand-blue ${saving ? "opacity-50" : ""}`}
              >
                <Text className="text-sm font-semibold text-white">
                  {saving ? "Saving…" : "Save transaction"}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </KeyboardAvoidingView>

        {scanning ? (
          <View className="absolute inset-0 items-center justify-center bg-black/40">
            <View className="items-center rounded-2xl bg-white px-6 py-5 dark:bg-brand-surface">
              <ActivityIndicator color={COLORS.brandBlue} />
              <Text className="mt-3 text-sm text-brand-bg dark:text-brand-text-primary">
                Reading receipt…
              </Text>
            </View>
          </View>
        ) : null}

        <VoiceRecorderModal
          visible={voiceOpen}
          onClose={() => setVoiceOpen(false)}
          onExtracted={handleVoiceExtracted}
        />

        <ReceiptScannerModal
          visible={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onCaptured={handleReceiptCaptured}
        />
      </SafeAreaView>
    </View>
  );
}
