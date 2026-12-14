import { http, HttpResponse } from "msw/http";
import { seedCategories } from "../data/seed";

export const categoryHandlers = [
  http.get("*/api/categories", () => HttpResponse.json(seedCategories)),
];
