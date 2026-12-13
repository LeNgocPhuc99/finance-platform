import { useAuth, useUser } from "@clerk/expo";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  CurrencyPicker,
  type CurrencyEntry,
} from "@/components/currency-picker";
import { AccountModal } from "@/features/account/components/account-modal";
import type { Account, AccountType } from "@/features/account/types";
import { useAccountQuery } from "@/features/account/use-account-query";
import { useConfirmDeleteAccount } from "@/features/account/use-confirm-delete-account";
import { useUserStore } from "@/features/user/store";
import { useChangeAvatar } from "@/features/user/use-change-avatar";
import { useUpdateCurrency } from "@/features/user/use-update-currency";
import { formatPrice } from "@/lib/format";
import { useConfirm } from "@/providers/confirm-provider";
import { useToast } from "@/providers/toast-provider";

const ACCOUNT_ICON: Record<AccountType, keyof typeof Feather.glyphMap> = {
  CASH: "dollar-sign",
  BANK: "home",
  CREDIT_CARD: "credit-card",
  SAVINGS: "shield",
};

const CARD_CLASS =
  "mx-5 overflow-hidden rounded-2xl border border-[#E8E6DF] bg-white dark:border-brand-surface-border dark:bg-brand-surface";

function SectionLabel({ children }: { children: string }) {
  return (
    <Text className="mx-5 mb-2 mt-6 text-[11px] uppercase tracking-wide text-brand-text-muted dark:text-brand-text-secondary">
      {children}
    </Text>
  );
}

type RowProps = {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value?: string;
  onPress: () => void;
  showChevron?: boolean;
  danger?: boolean;
  /** Drops the divider under the bottom row of a card. */
  last?: boolean;
};

function Row({
  icon,
  label,
  value,
  onPress,
  showChevron = true,
  danger = false,
  last = false,
}: RowProps) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      className={`flex-row items-center px-4 py-3.5 ${last ? "" : "border-b border-[#F0EEE7] dark:border-brand-surface-border"}`}
    >
      <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-[#F5F4F0] dark:bg-brand-bg">
        <Feather name={icon} size={15} color={danger ? "#FF6B4A" : "#8A8D96"} />
      </View>
      <Text
        numberOfLines={1}
        className={`mr-2 flex-1 text-sm ${danger ? "text-brand-coral" : "text-brand-bg dark:text-brand-text-primary"}`}
      >
        {label}
      </Text>
      {value ? (
        <Text className="mr-2 text-xs text-brand-text-secondary">{value}</Text>
      ) : null}
      {showChevron ? (
        <Feather name="chevron-right" size={16} color="#8A8D96" />
      ) : null}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { user } = useUser();
  const { signOut } = useAuth();
  const currency = useUserStore((state) => state.currency);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [currencyPickerOpen, setCurrencyPickerOpen] = useState(false);

  const accounts = useAccountQuery();
  const changeAvatar = useChangeAvatar();
  const updateCurrency = useUpdateCurrency();
  const confirmDeleteAccount = useConfirmDeleteAccount();
  const confirm = useConfirm();
  const toast = useToast();

  const openAccount = (account: Account | null) => {
    setEditingAccount(account);
    setModalVisible(true);
  };

  const handlePickAvatar = () => {
    changeAvatar.mutate(undefined, {
      onError: (error) => {
        console.error("Avatar upload failed:", error);
        toast.error("Couldn't upload your photo.");
      },
    });
  };

  // The sheet closes first: two stacked modals are unreliable on iOS.
  const handleDelete = (account: Account) => {
    setModalVisible(false);
    confirmDeleteAccount(account);
  };

  const handleCurrencySelect = async ({ code }: CurrencyEntry) => {
    setCurrencyPickerOpen(false);
    if (code === currency) return;
    try {
      const changed = await confirm({
        title: `Change currency to ${code}?`,
        message:
          "Only the symbol changes. Your amounts are not converted to the new currency.",
        confirmLabel: "Change",
        action: () => updateCurrency.mutateAsync(code),
      });
      if (changed) toast.success("Currency updated");
    } catch (error) {
      console.error("Error updating currency:", error);
      toast.error("Couldn't update your currency.");
    }
  };

  const handleSignOut = async () => {
    try {
      // The guard in the root layout moves to sign-in by itself.
      await confirm({
        title: "Sign out",
        message: "Are you sure you want to sign out?",
        confirmLabel: "Sign out",
        destructive: true,
        action: () => signOut(),
      });
    } catch (error) {
      console.error("Sign out failed:", error);
      toast.error("Couldn't sign out. Please try again.");
    }
  };

  const fullName = user?.fullName || "Your account";

  // Classes go on a View: className on SafeAreaView is not applied here.
  return (
    <View className="flex-1 bg-brand-body dark:bg-brand-bg">
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          <View className="px-5 pb-2 pt-3">
            <Text
              accessibilityRole="header"
              className="text-xl font-semibold text-brand-bg dark:text-brand-text-primary"
            >
              Profile
            </Text>
          </View>

          {/* User card */}
          <View className="mx-5 mt-2 items-center rounded-2xl bg-brand-bg px-5 py-6 dark:bg-brand-surface">
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
              onPress={handlePickAvatar}
              disabled={changeAvatar.isPending}
              activeOpacity={0.8}
              className="h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#2A2E3A] bg-[#1A1D26]"
            >
              {changeAvatar.isPending ? (
                <ActivityIndicator color="#8A8D96" />
              ) : user?.hasImage ? (
                <Image
                  source={{ uri: user.imageUrl }}
                  style={{ width: 80, height: 80 }}
                  contentFit="cover"
                />
              ) : (
                <Feather name="user" size={30} color="#8A8D96" />
              )}
              <View className="absolute inset-x-0 bottom-0 h-6 items-center justify-center bg-black/50">
                <Feather name="camera" size={13} color="#F2EFE9" />
              </View>
            </TouchableOpacity>

            <Text className="mt-3.5 text-2xl font-bold text-white">
              {fullName}
            </Text>
            <View className="mt-1 flex-row items-center gap-1.5">
              <Feather name="mail" size={11} color="#8A8D96" />
              <Text
                className="text-xs text-brand-text-secondary"
                numberOfLines={1}
              >
                {user?.primaryEmailAddress?.emailAddress}
              </Text>
            </View>
          </View>

          {/* Accounts */}
          <SectionLabel>Accounts</SectionLabel>
          <View className={CARD_CLASS}>
            {accounts.isPending ? (
              <View className="items-center px-4 py-5">
                <ActivityIndicator color="#8A8D96" />
              </View>
            ) : accounts.data ? (
              accounts.data.map((account) => (
                <Row
                  key={account.id}
                  icon={ACCOUNT_ICON[account.type]}
                  label={account.name + (account.isDefault ? " (default)" : "")}
                  value={formatPrice(account.balance, currency)}
                  onPress={() => openAccount(account)}
                />
              ))
            ) : (
              <Row
                icon="refresh-cw"
                label="Couldn't load your accounts. Tap to retry."
                onPress={() => accounts.refetch()}
                showChevron={false}
              />
            )}
            <Row
              icon="plus"
              label="Add account"
              onPress={() => openAccount(null)}
              last
            />
          </View>

          {/* Preferences */}
          <SectionLabel>Preferences</SectionLabel>
          <View className={CARD_CLASS}>
            <Row
              icon="dollar-sign"
              label="Currency"
              value={currency}
              onPress={() => setCurrencyPickerOpen(true)}
              last
            />
          </View>

          {/* Account actions */}
          <SectionLabel>Account</SectionLabel>
          <View className={CARD_CLASS}>
            <Row
              icon="log-out"
              label="Sign out"
              onPress={handleSignOut}
              showChevron={false}
              danger
              last
            />
          </View>
        </ScrollView>

        <AccountModal
          visible={modalVisible}
          account={editingAccount}
          onClose={() => setModalVisible(false)}
          onDelete={handleDelete}
        />

        <CurrencyPicker
          visible={currencyPickerOpen}
          selectedCode={currency}
          onSelect={handleCurrencySelect}
          onClose={() => setCurrencyPickerOpen(false)}
        />
      </SafeAreaView>
    </View>
  );
}
