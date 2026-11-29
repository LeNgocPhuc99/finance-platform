export type Budget = {
  id: string;
  userId: string;
  amount: number;
  lastAlertSent: string | null;
  lastAlertThreshold: number | null;
  createdAt: string;
  updatedAt: string;
};
