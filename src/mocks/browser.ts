import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

/** MSW for the browser: the same handlers the tests use. */
export const worker = setupWorker(...handlers);
