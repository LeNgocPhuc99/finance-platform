import {
  addDays,
  format,
  startOfDay,
  startOfMonth,
  subDays,
} from "date-fns";

import { getCategoryConfig } from "@/constants/categories";
import type { Budget } from "@/features/budget/types";
import { summarizeTransactions } from "@/features/transaction/summary";
import type { Transaction } from "@/features/transaction/types";
import { formatPrice } from "@/lib/format";

const RECENT_DAYS = 30;
// Keeps the request well under the function's size limit.
const MAX_LINES = 300;
const MAX_DESCRIPTION_LENGTH = 80;

/** First day of the last 30, counting today. */
const recentStart = (now: Date) =>
  startOfDay(subDays(now, RECENT_DAYS - 1));

/** The earliest date the summary needs: the month can be 31 days long. */
export function contextStart(now: Date) {
  const month = startOfMonth(now);
  const recent = recentStart(now);
  return month < recent ? month : recent;
}

/**
 * The user's data as text for the model. `transactions` must cover everything
 * from `contextStart(now)` to the end of the month, newest first.
 */
export function buildContext(
  transactions: Transaction[],
  budget: Budget | null,
  currency: string,
  now: Date,
) {
  const price = (amount: number) => formatPrice(amount, currency);
  const day = (date: Date) => format(date, "EEE d MMM yyyy");

  const monthStart = startOfMonth(now);
  const month = summarizeTransactions(
    transactions.filter((tx) => new Date(tx.date) >= monthStart),
  );

  const from = recentStart(now);
  const tomorrow = startOfDay(addDays(now, 1));
  const recent = summarizeTransactions(
    transactions.filter((tx) => {
      const date = new Date(tx.date);
      return date >= from && date < tomorrow;
    }),
  );

  const totals = (summary: typeof month) =>
    [
      `Income: ${price(summary.income)}`,
      `Expense: ${price(summary.expense)}`,
      "Expense by category:",
      ...(summary.breakdown.length
        ? summary.breakdown.map((c) => `- ${c.label}: ${price(c.amount)}`)
        : ["- none"]),
    ].join("\n");

  let budgetLine = "No monthly budget set. There are no category budgets.";
  if (budget) {
    const left = budget.amount - month.expense;
    budgetLine = `Monthly budget: ${price(budget.amount)}. Spent: ${price(
      month.expense,
    )}. ${left >= 0 ? `Remaining: ${price(left)}` : `Over by: ${price(-left)}`}. There are no category budgets.`;
  }

  // The opening balance is money the user already had, not a transaction.
  const listed = transactions.filter((tx) => tx.category !== "opening_balance");
  const lines = listed.slice(0, MAX_LINES).map((tx) => {
    const description = tx.description
      ?.replace(/\s+/g, " ")
      .slice(0, MAX_DESCRIPTION_LENGTH);
    return [
      `- ${day(new Date(tx.date))}`,
      tx.type,
      getCategoryConfig(tx.category).label,
      price(tx.amount),
      ...(description ? [description] : []),
    ].join(" | ");
  });

  return `Today is ${day(now)}. Currency: ${currency}.

This month (${format(monthStart, "MMMM yyyy")}):
${totals(month)}

Last ${RECENT_DAYS} days (${day(from)} to ${day(now)}):
${totals(recent)}

Budget:
${budgetLine}

Transactions since ${day(contextStart(now))}${
    listed.length > MAX_LINES
      ? ` (only the newest ${MAX_LINES} of ${listed.length} are listed)`
      : ""
  }:
${lines.join("\n") || "- none"}`;
}
