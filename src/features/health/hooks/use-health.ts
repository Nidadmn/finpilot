import { useQuery } from "@tanstack/react-query";
import { healthKeys } from "../queries/health-keys";
import { healthService } from "../services/health.service";

export function useHealth() {
  return useQuery({
    queryKey: healthKeys.report(),
    queryFn: ({ signal }) => healthService.get({ signal }),
    meta: { dependsOn: ["transactions", "budgets", "recurring"] },
  });
}
