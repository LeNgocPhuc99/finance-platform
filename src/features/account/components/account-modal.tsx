import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { FormSheetModal } from "@/components/form-sheet-modal";
import { OptionPills } from "@/components/option-pills";
import { COLORS } from "@/constants/theme";
import { accountSchema, type AccountFormValues } from "@/features/account/schema";
import type { Account, AccountType } from "@/features/account/types";
import { useSaveAccount } from "@/features/account/use-save-account";
import { useSetDefaultAccount } from "@/features/account/use-set-default-account";
import { useToast } from "@/providers/toast-provider";

const TYPE_OPTIONS: { key: AccountType; label: string }[] = [
  { key: "CASH", label: "Cash" },
  { key: "BANK", label: "Bank" },
  { key: "CREDIT_CARD", label: "Credit card" },
  { key: "SAVINGS", label: "Savings" },
];

const LABEL_CLASS =
  "mb-1.5 text-xs font-medium text-[#1A1D26] dark:text-brand-text-primary";

type AccountModalProps = {
  visible: boolean;
  /** null adds a new account. */
  account: Account | null;
  onClose: () => void;
  onDelete: (account: Account) => void;
};

export function AccountModal({
  visible,
  account,
  onClose,
  onDelete,
}: AccountModalProps) {
  // Held here so the sheet cannot be dismissed while a request is running.
  const save = useSaveAccount();
  const setDefault = useSetDefaultAccount();
  const toast = useToast();
  const busy = save.isPending || setDefault.isPending;

  const submit = (values: AccountFormValues) => {
    save.mutate(
      { id: account?.id, values },
      {
        onSuccess: () => {
          toast.success(account ? "Account updated" : "Account added");
          onClose();
        },
        onError: (error) => {
          console.error("Error saving account:", error);
          toast.error("Couldn't save the account.");
        },
      },
    );
  };

  const makeDefault = (accountId: string) => {
    setDefault.mutate(accountId, {
      onSuccess: () => {
        toast.success("Default account changed");
        onClose();
      },
      onError: (error) => {
        console.error("Error setting default account:", error);
        toast.error("Couldn't set this as the default account.");
      },
    });
  };

  return (
    <FormSheetModal
      visible={visible}
      title={account ? "Edit account" : "Add account"}
      onClose={onClose}
      dismissible={!busy}
    >
      {/* The sheet unmounts its content when closed, so the form starts fresh. */}
      <AccountForm account={account} saving={save.isPending} onSubmit={submit} />

      {account && !account.isDefault ? (
        <View className="mt-3 flex-row gap-3">
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => makeDefault(account.id)}
            disabled={busy}
            className={`flex-1 items-center rounded-xl border border-[#E8E6DF] py-3 dark:border-brand-surface-border ${busy ? "opacity-50" : ""}`}
          >
            <Text className="text-sm font-medium text-brand-blue">
              Set as default
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => onDelete(account)}
            disabled={busy}
            className={`flex-1 items-center rounded-xl border border-brand-coral py-3 ${busy ? "opacity-50" : ""}`}
          >
            <Text className="text-sm font-medium text-brand-coral">Delete</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {account?.isDefault ? (
        <Text className="mt-3 text-center text-xs text-brand-text-secondary">
          This is your default account. To delete it, set another one as default
          first.
        </Text>
      ) : null}
    </FormSheetModal>
  );
}

type AccountFormProps = {
  account: Account | null;
  saving: boolean;
  onSubmit: (values: AccountFormValues) => void;
};

function AccountForm({ account, saving, onSubmit }: AccountFormProps) {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: account?.name ?? "",
      type: account?.type ?? "BANK",
    },
  });

  return (
    <View>
      <Text className={LABEL_CLASS}>Name</Text>
      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <TextInput
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            placeholder="e.g. Vietcombank"
            placeholderTextColor={COLORS.placeholder}
            accessibilityLabel="Account name"
            className="rounded-xl border border-[#E8E6DF] bg-white py-3.5 pl-4 pr-4 text-sm text-[#1A1D26] dark:border-brand-surface-border dark:bg-brand-bg dark:text-brand-text-primary"
          />
        )}
      />
      {errors.name ? (
        <Text className="mt-1.5 text-xs text-brand-coral">
          {errors.name.message}
        </Text>
      ) : null}

      <Text className={`mt-4 ${LABEL_CLASS}`}>Type</Text>
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <OptionPills
            options={TYPE_OPTIONS}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <TouchableOpacity
        accessibilityRole="button"
        onPress={() => handleSubmit(onSubmit)()}
        disabled={saving}
        className={`mt-5 items-center rounded-xl bg-brand-blue py-3.5 ${saving ? "opacity-50" : ""}`}
      >
        {saving ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-sm font-semibold text-white">
            {account ? "Save changes" : "Add account"}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
