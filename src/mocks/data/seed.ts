import { accountSchema } from "@/features/accounts/schemas/account.schema";
import { budgetSchema } from "@/features/budgets/schemas/budget.schema";
import { categorySchema } from "@/features/categories/schemas/category.schema";
import { goalSchema } from "@/features/goals/schemas/goal.schema";
import { recurringSchema } from "@/features/recurring/schemas/recurring.schema";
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
  recurringId?: string,
) => ({
  id,
  accountId: "acc_main",
  currency: "TRY",
  date,
  type,
  categoryId,
  title,
  amount,
  ...(recurringId && { recurringId }),
});

export const seedTransactions = transactionSchema
  .array()
  .parse([
    t(
      "txn_001",
      "2026-10-01",
      "INCOME",
      "salary",
      "Monthly Salary",
      3500000,
      "rec_salary",
    ),
    t("txn_002", "2026-10-03", "EXPENSE", "rent", "October Rent", 1200000, "rec_rent"),
    t("txn_003", "2026-10-05", "EXPENSE", "food", "Grocery Shopping", 185050),
    t("txn_004", "2026-10-08", "EXPENSE", "transport", "Metro Card Top-up", 45000),
    t("txn_005", "2026-10-14", "EXPENSE", "restaurants", "Dinner with Friends", 62000),
    t("txn_006", "2026-10-20", "EXPENSE", "entertainment", "Cinema", 29900),
    t("txn_007", "2026-10-27", "EXPENSE", "food", "Grocery Shopping", 210075),
    t("txn_008", "2026-10-31", "INCOME", "freelance", "Freelance Project", 450000),
    t(
      "txn_009",
      "2026-11-01",
      "INCOME",
      "salary",
      "Monthly Salary",
      3500000,
      "rec_salary",
    ),
    t("txn_010", "2026-11-02", "EXPENSE", "rent", "November Rent", 1200000, "rec_rent"),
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

/** Monthly contributions on the 1st, from `from` for `count` months. */
function monthly(prefix: string, from: string, count: number, amount: number) {
  const [year, month] = from.split("-").map(Number) as [number, number];
  return Array.from({ length: count }, (_, i) => {
    const index = year * 12 + (month - 1) + i;
    const key = `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
    return { id: `${prefix}_${i + 1}`, amount, date: `${key}-01` };
  });
}

/**
 * Judged on 2026-11-14 (the day tests use as today): one goal on track, one
 * behind, one completed and one without a deadline.
 */
export const seedGoals = goalSchema.array().parse([
  {
    id: "goal_emergency",
    name: "Emergency fund",
    targetAmount: 6000000,
    targetDate: "2027-04-30",
    createdOn: "2026-05-01",
    contributions: monthly("con_emergency", "2026-05", 7, 500000),
  },
  {
    id: "goal_holiday",
    name: "Summer holiday",
    targetAmount: 2500000,
    targetDate: "2027-06-01",
    createdOn: "2026-09-01",
    contributions: [
      { id: "con_holiday_1", amount: 200000, date: "2026-09-01" },
      { id: "con_holiday_2", amount: 150000, date: "2026-10-01" },
    ],
  },
  {
    id: "goal_laptop",
    name: "New laptop",
    targetAmount: 4500000,
    targetDate: "2026-10-31",
    createdOn: "2026-03-01",
    contributions: monthly("con_laptop", "2026-03", 8, 562500),
  },
  {
    id: "goal_gift",
    name: "Wedding gift",
    targetAmount: 300000,
    createdOn: "2026-10-01",
    contributions: [{ id: "con_gift_1", amount: 100000, date: "2026-10-01" }],
  },
]);

/**
 * Judged on 2026-11-14: hosting is due soon, the metro top-up is overdue,
 * the course has ended. Salary and rent are linked to their transactions.
 */
export const seedRecurring = recurringSchema.array().parse([
  {
    id: "rec_salary",
    title: "Monthly Salary",
    type: "INCOME",
    categoryId: "salary",
    amount: 3500000,
    frequency: "MONTHLY",
    interval: 1,
    startDate: "2026-01-01",
    paidThrough: "2026-11-01",
  },
  {
    id: "rec_rent",
    title: "Rent",
    type: "EXPENSE",
    categoryId: "rent",
    amount: 1200000,
    frequency: "MONTHLY",
    interval: 1,
    startDate: "2026-01-02",
    paidThrough: "2026-11-02",
  },
  {
    id: "rec_streaming",
    title: "Streaming subscription",
    type: "EXPENSE",
    categoryId: "entertainment",
    amount: 19999,
    frequency: "MONTHLY",
    interval: 1,
    startDate: "2026-01-31",
    paidThrough: "2026-10-31",
  },
  {
    id: "rec_metro",
    title: "Metro card top-up",
    type: "EXPENSE",
    categoryId: "transport",
    amount: 25000,
    frequency: "WEEKLY",
    interval: 2,
    startDate: "2026-09-07",
    paidThrough: "2026-10-19",
  },
  {
    id: "rec_hosting",
    title: "Website hosting",
    type: "EXPENSE",
    categoryId: "entertainment",
    amount: 120000,
    frequency: "YEARLY",
    interval: 1,
    startDate: "2025-11-20",
    paidThrough: "2025-11-20",
  },
  {
    id: "rec_course",
    title: "Online course",
    type: "EXPENSE",
    categoryId: "entertainment",
    amount: 50000,
    frequency: "MONTHLY",
    interval: 1,
    startDate: "2026-06-15",
    endDate: "2026-09-15",
    paidThrough: "2026-09-15",
  },
]);
