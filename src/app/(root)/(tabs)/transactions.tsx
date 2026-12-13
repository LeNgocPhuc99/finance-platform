import Feather from "@expo/vector-icons/Feather";
import { useDeferredValue, useState } from "react";
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AddFab } from "@/components/add-fab";
import { COLORS } from "@/constants/theme";
import { useAccountQuery } from "@/features/account/use-account-query";
import {
  FilterChips,
  type FilterOption,
} from "@/features/transaction/components/filter-chips";
import { TransactionList } from "@/features/transaction/components/transaction-list";
import { EXPORT_WINDOW_DAYS } from "@/features/transaction/export";
import type { TransactionType } from "@/features/transaction/types";
import { useExportTransactions } from "@/features/transaction/use-export-transactions";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useToast } from "@/providers/toast-provider";

const TYPE_OPTIONS: FilterOption<TransactionType | null>[] = [
  { label: "All", value: null },
  { label: "Income", value: "INCOME" },
  { label: "Expense", value: "EXPENSE" },
];

export default function TransactionsScreen() {
  const [type, setType] = useState<TransactionType | null>(null);
  const [selectedAccountId, setAccountId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());

  const accounts = useAccountQuery();
  // A deleted account falls back to "All accounts".
  const accountId = accounts.data?.some((a) => a.id === selectedAccountId)
    ? selectedAccountId
    : null;

  // The chips follow `type` / `accountId` at once; the list follows the
  // deferred copies, so re-rendering it never delays the pressed chip.
  const listType = useDeferredValue(type);
  const listAccountId = useDeferredValue(accountId);
  const switching = type !== listType || accountId !== listAccountId;

  const exporter = useExportTransactions();
  const toast = useToast();

  const handleExport = () => {
    exporter.mutate(
      { type, accountId },
      {
        onSuccess: (count) => {
          if (count === 0) {
            toast.error(
              `No transactions in the last ${EXPORT_WINDOW_DAYS} days.`,
            );
          }
        },
        onError: (error) => {
          console.error("Export failed:", error);
          toast.error("Couldn't export transactions.");
        },
      },
    );
  };

  const accountOptions: FilterOption<string | null>[] = [
    { label: "All accounts", value: null },
    ...(accounts.data ?? []).map((a) => ({ label: a.name, value: a.id })),
  ];

  return (
    <View className="flex-1 bg-brand-body dark:bg-brand-bg">
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View className="gap-2.5 pb-2 pt-3">
          <View className="flex-row items-center justify-between px-5">
            <Text className="text-xl font-semibold text-[#1A1D26] dark:text-brand-text-primary">
              Transactions
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Export to CSV"
              onPress={handleExport}
              disabled={exporter.isPending}
              className="h-9 w-9 items-center justify-center rounded-full border border-[#E8E6DF] bg-white dark:border-brand-surface-border dark:bg-brand-surface"
            >
              {exporter.isPending ? (
                <ActivityIndicator size="small" color="#8A8D96" />
              ) : (
                <Feather name="download" size={15} color="#8A8D96" />
              )}
            </TouchableOpacity>
          </View>

          <View className="mx-5 flex-row items-center gap-2 rounded-xl border border-[#E8E6DF] bg-white px-3.5 dark:border-brand-surface-border dark:bg-brand-surface">
            <Feather name="search" size={15} color="#8A8D96" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search transactions"
              placeholderTextColor={COLORS.placeholder}
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Search transactions"
              className="flex-1 py-2.5 text-sm text-[#1A1D26] dark:text-brand-text-primary"
            />
            {search.length > 0 && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setSearch("")}
                hitSlop={8}
              >
                <Feather name="x" size={15} color="#8A8D96" />
              </TouchableOpacity>
            )}
          </View>

          <FilterChips options={TYPE_OPTIONS} value={type} onChange={setType} />
          <FilterChips
            options={accountOptions}
            value={accountId}
            onChange={setAccountId}
          />
        </View>

        {/* Dimmed until the list catches up with the chips. */}
        <View className="flex-1" style={{ opacity: switching ? 0.4 : 1 }}>
          <TransactionList
            type={listType}
            accountId={listAccountId}
            search={debouncedSearch}
          />
        </View>

        <AddFab />
      </SafeAreaView>
    </View>
  );
}
