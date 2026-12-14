import { describe, expect, it } from "vitest";
import { route } from "./route";
import { matchRoute } from "./router";

const ok = async () => new Response(null);
const routes = [
  route("GET", "/api/goals", ok),
  route("POST", "/api/goals/import", ok),
  route("PUT", "/api/goals/:id", ok),
  route("POST", "/api/goals/:id/contributions", ok),
];

describe("matchRoute", () => {
  it("matches a fixed path", () => {
    expect(matchRoute(routes, "GET", "/api/goals")).toMatchObject({ kind: "found" });
  });

  it("captures and decodes parameters", () => {
    const match = matchRoute(routes, "POST", "/api/goals/goal%201/contributions");
    expect(match).toMatchObject({ kind: "found", params: { id: "goal 1" } });
  });

  it("prefers the route whose method matches", () => {
    const match = matchRoute(routes, "POST", "/api/goals/import");
    expect(match.kind === "found" && match.route.path).toBe("/api/goals/import");
  });

  it("reports a known path with another method as 405", () => {
    expect(matchRoute(routes, "DELETE", "/api/goals")).toEqual({
      kind: "method-not-allowed",
    });
  });

  it.each(["/api/goal", "/api/goals/1/2/3", "/api/goals/%E0"])(
    "does not match %s",
    (path) => {
      expect(matchRoute(routes, "PUT", path).kind).not.toBe("found");
    },
  );
});
