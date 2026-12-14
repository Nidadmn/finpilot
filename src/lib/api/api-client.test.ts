import { http, HttpResponse } from "msw/http";
import { z } from "zod";
import { describe, expect, it } from "vitest";
import { server } from "@/mocks/server";
import { ApiError, createApiClient } from "./api-client";

const okSchema = z.object({ ok: z.literal(true) });

describe("createApiClient beforeRequest", () => {
  it("waits for beforeRequest before sending the request", async () => {
    const events: string[] = [];
    server.use(
      http.get("*/api/ping", () => {
        events.push("request");
        return HttpResponse.json({ ok: true });
      }),
    );

    const client = createApiClient("http://finpilot.test", {
      beforeRequest: async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        events.push("ready");
      },
    });

    await expect(client.get("/api/ping", okSchema)).resolves.toEqual({ ok: true });
    expect(events).toEqual(["ready", "request"]);
  });

  it("does not send the request when beforeRequest fails", async () => {
    let requested = false;
    server.use(
      http.get("*/api/ping", () => {
        requested = true;
        return HttpResponse.json({ ok: true });
      }),
    );

    const client = createApiClient("http://finpilot.test", {
      beforeRequest: () => Promise.reject(new Error("worker failed")),
    });

    await expect(client.get("/api/ping", okSchema)).rejects.toThrow("worker failed");
    expect(requested).toBe(false);
  });
});

describe("createApiClient cancellation", () => {
  it("rethrows an abort untouched instead of reporting a network error", async () => {
    server.use(http.get("*/api/ping", () => HttpResponse.json({ ok: true })));
    const client = createApiClient("http://finpilot.test");
    const controller = new AbortController();
    controller.abort();

    const error = await client
      .get("/api/ping", okSchema, {}, { signal: controller.signal })
      .catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: "AbortError" });
  });
});
