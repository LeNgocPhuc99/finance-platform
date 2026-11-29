export type AccountType = "CASH" | "BANK" | "CREDIT_CARD" | "SAVINGS";

export type Account = {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  balance: number;
  isDefault: boolean;
  createdAt: string;
};
