import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useAccountQuery } from "@/features/account/use-account-query";
import { DailyFlowChart } from "@/features/transaction/components/daily-flow-chart";
import { TransactionListSkeleton } from "@/features/transaction/components/transaction-list-skeleton";
import { TransactionRow } from "@/features/transaction/components/transaction-row";
import type { TransactionType } from "@/features/transaction/types";
import { useConfirmDeleteTransaction } from "@/features/transaction/use-confirm-delete-transaction";
import { useMonthTransactionsQuery } from "@/features/transaction/use-month-transactions-query";
import { useTransactionsQuery } from "@/features/transaction/use-transaction-query";
import { useUserStore } from "@/features/user/store";

type TransactionListProps = {
  type: TransactionType | null;
  accountId: string | null;
  search: string;
};

/**
 * The chart and paged rows for one set of filters. Kept apart from the screen
 * so that pressing a filter chip does not have to re-render it first.
 */
export function TransactionList({
  type,
  accountId,
  search,
}: TransactionListProps) {
  const currency = useUserStore((state) => state.currency);
  const list = useTransactionsQuery({ type, accountId, search });
  const month = useMonthTransactionsQuery();
  const accounts = useAccountQuery();
  const confirmDelete = useConfirmDeleteTransaction();

  // Local flag: the spinner shows only for pull-to-refresh.
  const [refreshing, setRefreshing] = useState(false);
  // No try/finally here: React Compiler skips components that use it.
  const refetchAll = () => {
    setRefreshing(true);
    Promise.all([list.refetch(), month.refetch(), accounts.refetch()]).finally(
      () => setRefreshing(false),
    );
  };

  const loadMore = () => {
    if (list.hasNextPage && !list.isFetching && !list.isFetchNextPageError) {
      list.fetchNextPage();
    }
  };

  // The chart compares income with expense, so it ignores the type filter.
  const chartRows = (month.data ?? []).filter(
    (tx) => !accountId || tx.accountId === accountId,
  );

  if (list.isError && !list.data) {
    return (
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
    );
  }

  return (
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
      // Rows are costly on low-end phones; render little beyond the screen.
      initialNumToRender={6}
      maxToRenderPerBatch={4}
      windowSize={5}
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
        search ? undefined : <DailyFlowChart transactions={chartRows} />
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
        list.isPending ? (
          <TransactionListSkeleton />
        ) : (
          <View className="items-center justify-center py-20">
            <Feather name="inbox" size={32} color="#8A8D96" />
            <Text className="mt-3 text-sm text-brand-text-secondary">
              {search ? "No matching transactions" : "No transactions yet"}
            </Text>
          </View>
        )
      }
    />
  );
}
