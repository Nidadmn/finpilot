import { categoryHandlers } from "./categories";
import { dashboardHandlers } from "./dashboard";
import { transactionHandlers } from "./transactions";

export const handlers = [
  ...categoryHandlers,
  ...dashboardHandlers,
  ...transactionHandlers,
];
