import { setupServer } from "msw/node";
import { handlers } from "./handlers";

/** MSW for Node: used by Vitest. The browser worker comes with the UI step. */
export const server = setupServer(...handlers);
