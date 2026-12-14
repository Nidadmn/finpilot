import { apiClient, type ApiClient, type RequestOptions } from "@/lib/api/api-client";
import { categorySchema, type Category } from "../schemas/category.schema";

const categoryListSchema = categorySchema.array();

export function createCategoryService(client: ApiClient) {
  return {
    list(options?: RequestOptions): Promise<Category[]> {
      return client.get("/api/categories", categoryListSchema, {}, options);
    },
  };
}

export const categoryService = createCategoryService(apiClient);
