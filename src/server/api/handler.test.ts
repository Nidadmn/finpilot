import { describe, expect, it, vi } from "vitest";
import { demoStore } from "@/mocks/demo-store";
import { createApiHandler } from "./handler";
import { route } from "./route";
import { json } from "./responses";

const routes = [
  route("GET", "/api/whoami", async ({ store }) => json({ today: store.today() })),
  route("GET", "/api/boom", async () => {
    throw new Error("SELECT secret FROM users");
  }),
];

function handler(userId: string | null) {
  const storeFor = vi.fn(async () => demoStore);
  const onError = vi.fn();
  const handle = createApiHandler({
    routes,
    getUserId: async () => userId,
    storeFor,
    onError,
  });
  return { handle, storeFor, onError };
}

const get = (path: string) => new Request(`http://localhost${path}`);

describe("createApiHandler", () => {
  it("refuses requests without a session before touching any data", async () => {
    const { handle, storeFor } = handler(null);
    const response = await handle(get("/api/whoami"));
    expect(response.status).toBe(401);
    expect(storeFor).not.toHaveBeenCalled();
  });

  it("serves the signed-in user's store", async () => {
    const { handle, storeFor } = handler("alice");
    const response = await handle(get("/api/whoami"));
    expect(response.status).toBe(200);
    expect(storeFor).toHaveBeenCalledWith("alice");
  });

  it("answers 404 and 405 for unknown paths and methods", async () => {
    const { handle } = handler("alice");
    expect((await handle(get("/api/nope"))).status).toBe(404);
    const post = new Request("http://localhost/api/whoami", { method: "POST" });
    expect((await handle(post)).status).toBe(405);
  });

  it("hides internal errors behind a generic 500", async () => {
    const { handle, onError } = handler("alice");
    const response = await handle(get("/api/boom"));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret");
    expect(onError).toHaveBeenCalledOnce();
  });
});
