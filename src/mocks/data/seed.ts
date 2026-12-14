import { accountSchema } from "@/features/accounts/schemas/account.schema";
import { budgetSchema } from "@/features/budgets/schemas/budget.schema";
import { categorySchema } from "@/features/categories/schemas/category.schema";
import { transactionSchema } from "@/features/transactions/schemas/transaction.schema";

/**
 * Raw seed data is parsed through the real schemas. A typo in the seed fails at
 * load time, and dates come out as branded CalendarDate values.
 */
export const seedAccounts = accountSchema.array().parse([
  {
    id: "acc_main",
    name: "Main Account",
    type: "CHECKING",
    currency: "TRY",
    initialBalance: 4500000,
  },
]);

export const seedCategories = categorySchema.array().parse([
  { id: "salary", name: "Salary", type: "INCOME", icon: "briefcase" },
  { id: "freelance", name: "Freelance", type: "INCOME", icon: "laptop" },
  { id: "food", name: "Groceries", type: "EXPENSE", icon: "shopping-basket" },
  { id: "restaurants", name: "Restaurants", type: "EXPENSE", icon: "utensils" },
  { id: "transport", name: "Transport", type: "EXPENSE", icon: "bus" },
  { id: "rent", name: "Rent", type: "EXPENSE", icon: "home" },
  { id: "entertainment", name: "Entertainment", type: "EXPENSE", icon: "ticket" },
]);

const t = (
  id: string,
  date: string,
  type: "INCOME" | "EXPENSE",
  categoryId: string,
  title: string,
  amount: number,
) => ({
  id,
  accountId: "acc_main",
  currency: "TRY",
  date,
  type,
  categoryId,
  title,
  amount,
});

export const seedTransactions = transactionSchema
  .array()
  .parse([
    t("txn_001", "2026-10-01", "INCOME", "salary", "Monthly Salary", 3500000),
    t("txn_002", "2026-10-03", "EXPENSE", "rent", "October Rent", 1200000),
    t("txn_003", "2026-10-05", "EXPENSE", "food", "Grocery Shopping", 185050),
    t("txn_004", "2026-10-08", "EXPENSE", "transport", "Metro Card Top-up", 45000),
    t("txn_005", "2026-10-14", "EXPENSE", "restaurants", "Dinner with Friends", 62000),
    t("txn_006", "2026-10-20", "EXPENSE", "entertainment", "Cinema", 29900),
    t("txn_007", "2026-10-27", "EXPENSE", "food", "Grocery Shopping", 210075),
    t("txn_008", "2026-10-31", "INCOME", "freelance", "Freelance Project", 450000),
    t("txn_009", "2026-11-01", "INCOME", "salary", "Monthly Salary", 3500000),
    t("txn_010", "2026-11-02", "EXPENSE", "rent", "November Rent", 1200000),
    t("txn_011", "2026-11-04", "EXPENSE", "food", "Grocery Shopping", 125000),
    t("txn_012", "2026-11-09", "EXPENSE", "restaurants", "Weekend Brunch", 98000),
    t("txn_013", "2026-11-10", "EXPENSE", "transport", "Metro Card Top-up", 52000),
    t("txn_014", "2026-11-12", "EXPENSE", "food", "Grocery Shopping", 143025),
    t("txn_015", "2026-11-13", "EXPENSE", "entertainment", "Concert Ticket", 79900),
  ]);

/**
 * One budget in every state for the latest month (November in the fixed seed):
 * groceries near the limit, rent exactly at it, entertainment over it.
 */
export const seedBudgets = budgetSchema.array().parse([
  { id: "bud_food", categoryId: "food", monthlyLimit: 300000 },
  { id: "bud_restaurants", categoryId: "restaurants", monthlyLimit: 150000 },
  { id: "bud_transport", categoryId: "transport", monthlyLimit: 60000 },
  { id: "bud_rent", categoryId: "rent", monthlyLimit: 1200000 },
  { id: "bud_entertainment", categoryId: "entertainment", monthlyLimit: 50000 },
]);
