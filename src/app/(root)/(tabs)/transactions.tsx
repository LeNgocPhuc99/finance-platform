import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AddFab } from "@/components/add-fab";
import { COLORS } from "@/constants/theme";
import { useAccountQuery } from "@/features/account/use-account-query";
import { DailyFlowChart } from "@/features/transaction/components/daily-flow-chart";
import {
  FilterChips,
  type FilterOption,
} from "@/features/transaction/components/filter-chips";
import { TransactionRow } from "@/features/transaction/components/transaction-row";
import { EXPORT_WINDOW_DAYS } from "@/features/transaction/export";
import type { TransactionType } from "@/features/transaction/types";
import { useConfirmDeleteTransaction } from "@/features/transaction/use-confirm-delete-transaction";
import { useExportTransactions } from "@/features/transaction/use-export-transactions";
import { useMonthTransactionsQuery } from "@/features/transaction/use-month-transactions-query";
import { useTransactionsQuery } from "@/features/transaction/use-transaction-query";
import { useUserStore } from "@/features/user/store";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useToast } from "@/providers/toast-provider";

const TYPE_OPTIONS: FilterOption<TransactionType | null>[] = [
  { label: "All", value: null },
  { label: "Income", value: "INCOME" },
  { label: "Expense", value: "EXPENSE" },
];

export default function TransactionsScreen() {
  const currency = useUserStore((state) => state.currency);
  const [type, setType] = useState<TransactionType | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());

  const list = useTransactionsQuery({
    type,
    accountId,
    search: debouncedSearch,
  });
  const month = useMonthTransactionsQuery();
  const accounts = useAccountQuery();
  const confirmDelete = useConfirmDeleteTransaction();
  const exporter = useExportTransactions();
  const toast = useToast();

  // Local flag: the spinner shows only for pull-to-refresh.
  const [refreshing, setRefreshing] = useState(false);
  const refetchAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([list.refetch(), month.refetch(), accounts.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  const loadMore = () => {
    if (list.hasNextPage && !list.isFetching && !list.isFetchNextPageError) {
      list.fetchNextPage();
    }
  };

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
  // The chart compares income with expense, so it ignores the type filter.
  const chartRows = (month.data ?? []).filter(
    (tx) => !accountId || tx.accountId === accountId,
  );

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

        {list.isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#1A85FF" />
          </View>
        ) : list.isError && !list.data ? (
          <View className="flex-1 items-center justify-center px-10">
            <Feather name="alert-circle" size={32} color="#FF6B4A" />
            <Text className="mt-3 text-center text-sm text-brand-text-secondary">
              Couldn&apos;t load transactions.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={refetchAll}
              className="mt-4 rounded-full bg-brand-blue px-5 py-2.5"
            >
              <Text className="text-xs font-medium text-white">Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={list.data}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TransactionRow
                transaction={item}
                currency={currency}
                onDelete={confirmDelete}
              />
            )}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 8,
              // Room for the floating button.
              paddingBottom: 96,
            }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={refetchAll}
                colors={["#1A85FF"]}
              />
            }
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            ListHeaderComponent={
              debouncedSearch ? undefined : (
                <DailyFlowChart transactions={chartRows} />
              )
            }
            ListFooterComponent={
              list.isFetchingNextPage ? (
                <ActivityIndicator color="#1A85FF" />
              ) : list.isFetchNextPageError ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => list.fetchNextPage()}
                  className="items-center py-3"
                >
                  <Text className="text-xs text-brand-coral">
                    Couldn&apos;t load more. Tap to retry.
                  </Text>
                </TouchableOpacity>
              ) : undefined
            }
            ListEmptyComponent={
              <View className="items-center justify-center py-20">
                <Feather name="inbox" size={32} color="#8A8D96" />
                <Text className="mt-3 text-sm text-brand-text-secondary">
                  {debouncedSearch
                    ? "No matching transactions"
                    : "No transactions yet"}
                </Text>
              </View>
            }
          />
        )}

        <AddFab />
      </SafeAreaView>
    </View>
  );
}
