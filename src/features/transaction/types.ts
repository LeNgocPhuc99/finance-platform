import type { CategoryKey } from "@/constants/categories";

export type TransactionType = "INCOME" | "EXPENSE";
export type InputMethod = "MANUAL" | "RECEIPT_SCAN" | "VOICE";

export type Transaction = {
  id: string;
  userId: string;
  accountId: string;
  type: TransactionType;
  amount: number;
  category: CategoryKey;
  description: string | null;
  date: string;
  status: string;
  inputMethod: InputMethod;
  voiceTranscript: string | null;
  isFlagged: boolean;
  flagReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TransactionFilters = {
  type?: TransactionType | null;
  accountId?: string | null;
  /** Matches the description or the category name. */
  search?: string;
};
