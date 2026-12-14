import { z } from "zod";
import { monthKeySchema } from "@/schemas/primitives";

export const insightQuerySchema = z.object({ month: monthKeySchema });
