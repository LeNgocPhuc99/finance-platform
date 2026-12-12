import { format } from "date-fns";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import type { Transaction } from "@/features/transaction/types";

/** Number of days of history included in the export. */
export const EXPORT_WINDOW_DAYS = 30;

// Excel only reads the file as UTF-8 (e.g. Vietnamese text) with a BOM.
const UTF8_BOM = "\uFEFF";

function toCsvCell(value: string | number) {
  let str = String(value);
  // Spreadsheets run text starting with these characters as a formula.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function buildCsv(transactions: Transaction[]) {
  const header = [
    "Date",
    "Type",
    "Category",
    "Description",
    "Amount",
    "Input Method",
  ];
  const rows = transactions.map((tx) => [
    format(new Date(tx.date), "yyyy-MM-dd"),
    tx.type,
    tx.category,
    tx.description ?? "",
    tx.amount,
    tx.inputMethod,
  ]);

  return [header, ...rows]
    .map((row) => row.map(toCsvCell).join(","))
    .join("\r\n");
}

/** Writes the rows to a CSV file and opens the system share sheet. */
export async function shareTransactionsCsv(transactions: Transaction[]) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Sharing is not available on this device");
  }

  const fileName = `transactions-${format(new Date(), "yyyy-MM-dd")}.csv`;
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(UTF8_BOM + buildCsv(transactions));

  await Sharing.shareAsync(file.uri, {
    mimeType: "text/csv",
    dialogTitle: "Export transactions",
    UTI: "public.comma-separated-values-text",
  });
}
