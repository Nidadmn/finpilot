import { createApiHandler } from "@/server/api/handler";
import { routes } from "@/server/api/routes";
import { getAuth } from "@/server/auth";
import { getDatabase } from "@/server/db/client";
import { createDatabaseStore } from "@/server/db/store";
import { APP_TIME_ZONE, todayIn } from "@/server/today";

const handle = createApiHandler({
  routes,
  async getUserId(request) {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: request.headers });
    return session?.user.id ?? null;
  },
  async storeFor(userId) {
    return createDatabaseStore(await getDatabase(), {
      userId,
      today: () => todayIn(APP_TIME_ZONE),
    });
  },
  onError: (error) => console.error("API error", error),
});

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
