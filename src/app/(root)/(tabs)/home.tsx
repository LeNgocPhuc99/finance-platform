import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAccountQuery } from "@/features/account/use-account-query";
import { BudgetCard } from "@/features/budget/components/budget-card";
import { BudgetModal } from "@/features/budget/components/budget-modal";
import { useBudgetQuery } from "@/features/budget/use-budget-query";
import { HomeHeader } from "@/features/home/components/home-header";
import { ExpenseBreakdownCard } from "@/features/transaction/components/expense-breakdown-card";
import { TransactionRow } from "@/features/transaction/components/transaction-row";
import { summarizeTransactions } from "@/features/transaction/summary";
import { useConfirmDeleteTransaction } from "@/features/transaction/use-confirm-delete-transaction";
import { useMonthTransactionsQuery } from "@/features/transaction/use-month-transactions-query";
import { useTransactionsQuery } from "@/features/transaction/use-transaction-query";
import { useUserStore } from "@/features/user/store";


const RECENT_LIMIT = 5;

export default function HomeScreen() {
  const router = useRouter();
  const currency = useUserStore((state) => state.currency);

  const accounts = useAccountQuery();
  const recent = useTransactionsQuery();
  const month = useMonthTransactionsQuery();
  const budget = useBudgetQuery();

  const confirmDelete = useConfirmDeleteTransaction();

  // Local flag: the spinner shows only for pull-to-refresh, not for
  // background refetches.
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  // No try/finally here: React Compiler skips components that use it.
  const refetchAll = () => {
    setRefreshing(true);
    Promise.all([
      accounts.refetch(),
      recent.refetch(),
      month.refetch(),
      budget.refetch(),
    ]).finally(() => setRefreshing(false));
  };

  const hasError =
    accounts.isError || recent.isError || month.isError || budget.isError;
  const totalBalance = accounts.data
    ? accounts.data.reduce((sum, account) => sum + account.balance, 0)
    : null;
  const summary = month.data ? summarizeTransactions(month.data) : null;
  const recentTransactions = recent.data?.slice(0, RECENT_LIMIT) ?? [];

  return (
    <View className="flex-1 bg-brand-bg">
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refetchAll}
              tintColor="#F2EFE9"
              colors={["#1A85FF"]}
            />
          }
        >
          <HomeHeader
            totalBalance={totalBalance}
            monthIncome={summary?.income ?? null}
            monthExpense={summary?.expense ?? null}
            currency={currency}
          />

          {/* Body: follows the system theme. */}
          <View className="flex-1 bg-brand-body px-5 pb-5 pt-[18px] dark:bg-brand-bg">
            {hasError && (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={refetchAll}
                className="mb-[18px] rounded-[18px] border border-brand-coral p-4"
              >
                <Text className="text-sm text-brand-coral">
                  Some data could not be loaded. Tap to try again.
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => router.push("/assistant")}
              className="mb-[18px] flex-row items-center gap-2.5 rounded-[18px] border border-[#E8E6DF] bg-white p-3.5 dark:border-brand-surface-border dark:bg-brand-surface"
            >
              <View className="h-[26px] w-[26px] items-center justify-center rounded-full bg-[#1A85FF1A]">
                <View className="h-[7px] w-[7px] rounded-full bg-brand-blue" />
              </View>
              <Text className="flex-1 text-[13px] text-brand-text-muted dark:text-brand-text-secondary">
                Ask AI anything about your money
              </Text>
              <Feather name="arrow-right" size={16} color="#1A85FF" />
            </TouchableOpacity>

            {budget.data !== undefined && summary && (
              <BudgetCard
                budget={budget.data}
                spent={summary.expense}
                currency={currency}
                onPress={() => setBudgetModalOpen(true)}
              />
            )}

            {summary && summary.breakdown.length > 0 && (
              <ExpenseBreakdownCard
                breakdown={summary.breakdown}
                currency={currency}
              />
            )}

            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-sm font-medium text-[#1A1D26] dark:text-brand-text-primary">
                Recent transactions
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => router.push("/transactions")}
                className="py-1 pl-4"
              >
                <Text className="text-xs text-brand-text-secondary">
                  See all
                </Text>
              </TouchableOpacity>
            </View>

            {recent.isLoading ? (
              <View className="items-center py-6">
                <ActivityIndicator color="#1A85FF" />
              </View>
            ) : recentTransactions.length > 0 ? (
              recentTransactions.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  currency={currency}
                  onDelete={confirmDelete}
                />
              ))
            ) : recent.data ? (
              <View className="items-center py-6">
                <Feather name="inbox" size={28} color="#8A8D96" />
                <Text className="mt-3 text-sm text-brand-text-secondary">
                  No transactions yet
                </Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>

      <BudgetModal
        visible={budgetModalOpen}
        budget={budget.data ?? null}
        onClose={() => setBudgetModalOpen(false)}
      />
    </View>
  );
}
