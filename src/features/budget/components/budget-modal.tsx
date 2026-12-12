import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
} from "react-native";

import { FormSheetModal } from "@/components/form-sheet-modal";
import { COLORS } from "@/constants/theme";
import { budgetSchema, type BudgetFormValues } from "@/features/budget/schema";
import type { Budget } from "@/features/budget/types";
import { useUpsertBudget } from "@/features/budget/use-budget-mutation";
import { parseAmount } from "@/lib/amount";

type BudgetModalProps = {
  visible: boolean;
  /** null = no budget yet, so the sheet creates one. */
  budget: Budget | null;
  onClose: () => void;
};

export function BudgetModal({ visible, budget, onClose }: BudgetModalProps) {
  const { mutateAsync, isPending } = useUpsertBudget();

  const save = async (amount: number) => {
    await mutateAsync(amount);
    onClose();
  };

  return (
    <FormSheetModal
      visible={visible}
      title={budget ? "Edit monthly budget" : "Set monthly budget"}
      onClose={onClose}
      dismissible={!isPending}
    >
      {/* Mounted only while the sheet is open, so every opening starts fresh. */}
      <BudgetForm
        initialAmount={budget ? String(budget.amount) : ""}
        saving={isPending}
        onSave={save}
      />
    </FormSheetModal>
  );
}

function BudgetForm({
  initialAmount,
  saving,
  onSave,
}: {
  initialAmount: string;
  saving: boolean;
  onSave: (amount: number) => Promise<void>;
}) {
  const [saveError, setSaveError] = useState("");
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetSchema),
    mode: "onTouched",
    defaultValues: { amount: initialAmount },
  });

  const submit = async ({ amount }: BudgetFormValues) => {
    setSaveError("");
    try {
      await onSave(parseAmount(amount));
    } catch (error) {
      console.error("Error saving budget:", error);
      setSaveError("Something went wrong. Please try again.");
    }
  };

  return (
    <>
      <Text className="mb-1.5 text-sm font-medium text-[#1A1D26] dark:text-brand-text-primary">
        Monthly budget
      </Text>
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
            placeholder="e.g. 50000"
            placeholderTextColor={COLORS.placeholder}
            keyboardType="decimal-pad"
            returnKeyType="done"
            autoFocus
            accessibilityLabel="Monthly budget"
            className="rounded-xl border border-[#E8E6DF] bg-white px-5 py-3.5 text-base text-[#1A1D26] dark:border-brand-text-muted dark:bg-brand-bg dark:text-brand-text-primary"
          />
        )}
      />
      {errors.amount ? (
        <Text className="mt-2 text-sm text-brand-coral">
          {errors.amount.message}
        </Text>
      ) : null}
      {saveError ? (
        <Text className="mt-2 text-sm text-brand-coral">{saveError}</Text>
      ) : null}

      <TouchableOpacity
        accessibilityRole="button"
        onPress={() => handleSubmit(submit)()}
        disabled={saving}
        className={`mb-1 mt-5 items-center rounded-xl bg-brand-blue py-4 ${saving ? "opacity-50" : ""}`}
      >
        {saving ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-base font-semibold text-white">
            Save budget
          </Text>
        )}
      </TouchableOpacity>
    </>
  );
}
