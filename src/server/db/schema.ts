import {
  bigint,
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/*
 * Better Auth's tables (user, session, account, verification), with the
 * fields its Drizzle adapter expects.
 */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

/** A sign-in method of a user (here: email and password), not a bank account. */
export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/*
 * Finance data. Every row belongs to one user and is deleted with them.
 * Money is integer kuruş (bigint, read as a JS number: kuruş values stay far
 * below 2^53). Calendar days are `date` columns read as "YYYY-MM-DD" strings,
 * so no time zone ever touches them.
 */

const owner = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });
const money = (name: string) => bigint(name, { mode: "number" }).notNull();
const day = (name: string) => date(name, { mode: "string" });

export const transactions = pgTable(
  "transactions",
  {
    id: text("id").primaryKey(),
    userId: owner(),
    accountId: text("account_id").notNull(),
    categoryId: text("category_id").notNull(),
    title: text("title").notNull(),
    note: text("note"),
    amount: money("amount"),
    currency: text("currency").notNull(),
    type: text("type").notNull(),
    date: day("date").notNull(),
    recurringId: text("recurring_id"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("transactions_user_date_idx").on(t.userId, t.date)],
);

export const budgets = pgTable(
  "budgets",
  {
    id: text("id").primaryKey(),
    userId: owner(),
    categoryId: text("category_id").notNull(),
    monthlyLimit: money("monthly_limit"),
  },
  // One budget per category: the API checks it, the database guarantees it.
  (t) => [uniqueIndex("budgets_user_category_idx").on(t.userId, t.categoryId)],
);

export const goals = pgTable(
  "goals",
  {
    id: text("id").primaryKey(),
    userId: owner(),
    name: text("name").notNull(),
    targetAmount: money("target_amount"),
    targetDate: day("target_date"),
    createdOn: day("created_on").notNull(),
  },
  (t) => [index("goals_user_idx").on(t.userId)],
);

export const goalContributions = pgTable(
  "goal_contributions",
  {
    id: text("id").primaryKey(),
    goalId: text("goal_id")
      .notNull()
      .references(() => goals.id, { onDelete: "cascade" }),
    amount: money("amount"),
    date: day("date").notNull(),
  },
  (t) => [index("goal_contributions_goal_idx").on(t.goalId)],
);

export const recurring = pgTable(
  "recurring",
  {
    id: text("id").primaryKey(),
    userId: owner(),
    title: text("title").notNull(),
    type: text("type").notNull(),
    categoryId: text("category_id").notNull(),
    amount: money("amount"),
    frequency: text("frequency").notNull(),
    interval: integer("interval").notNull(),
    startDate: day("start_date").notNull(),
    endDate: day("end_date"),
    paidThrough: day("paid_through"),
  },
  (t) => [index("recurring_user_idx").on(t.userId)],
);
