import { categoryHandlers } from "./categories";
import { transactionHandlers } from "./transactions";

export const handlers = [...categoryHandlers, ...transactionHandlers];
