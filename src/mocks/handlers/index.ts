import { budgetHandlers } from "./budgets";
import { categoryHandlers } from "./categories";
import { dashboardHandlers } from "./dashboard";
import { goalHandlers } from "./goals";
import { insightHandlers } from "./insights";
import { recurringHandlers } from "./recurring";
import { transactionHandlers } from "./transactions";

export const handlers = [
  ...budgetHandlers,
  ...categoryHandlers,
  ...dashboardHandlers,
  ...goalHandlers,
  ...insightHandlers,
  ...recurringHandlers,
  ...transactionHandlers,
];
