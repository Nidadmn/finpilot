import { categorySchema } from "./schemas/category.schema";

/** The fixed category list every user (and the demo) starts with. */
export const defaultCategories = categorySchema.array().parse([
  { id: "salary", name: "Salary", type: "INCOME", icon: "briefcase" },
  { id: "freelance", name: "Freelance", type: "INCOME", icon: "laptop" },
  { id: "food", name: "Groceries", type: "EXPENSE", icon: "shopping-basket" },
  { id: "restaurants", name: "Restaurants", type: "EXPENSE", icon: "utensils" },
  { id: "transport", name: "Transport", type: "EXPENSE", icon: "bus" },
  { id: "rent", name: "Rent", type: "EXPENSE", icon: "home" },
  { id: "entertainment", name: "Entertainment", type: "EXPENSE", icon: "ticket" },
]);
