import { http, HttpResponse } from "msw/http";
import { db } from "../db";

export const categoryHandlers = [
  http.get("*/api/categories", () => HttpResponse.json(db.categories.all())),
];
