import { budgetHandlers } from "./budgets";
import { categoryHandlers } from "./categories";
import { dashboardHandlers } from "./dashboard";
import { forecastHandlers } from "./forecast";
import { goalHandlers } from "./goals";
import { healthHandlers } from "./health";
import { insightHandlers } from "./insights";
import { recurringHandlers } from "./recurring";
import { transactionHandlers } from "./transactions";

export const handlers = [
  ...budgetHandlers,
  ...categoryHandlers,
  ...dashboardHandlers,
  ...forecastHandlers,
  ...goalHandlers,
  ...healthHandlers,
  ...insightHandlers,
  ...recurringHandlers,
  ...transactionHandlers,
];
