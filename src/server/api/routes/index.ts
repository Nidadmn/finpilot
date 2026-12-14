import { budgetRoutes } from "./budgets";
import { goalRoutes } from "./goals";
import { recurringRoutes } from "./recurring";
import { reportRoutes } from "./reports";
import { transactionRoutes } from "./transactions";

/** Every API endpoint. MSW (demo) and the Next route handler both serve this list. */
export const routes = [
  ...budgetRoutes,
  ...goalRoutes,
  ...recurringRoutes,
  ...reportRoutes,
  ...transactionRoutes,
];
