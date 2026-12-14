import { describe, expect, it } from "vitest";
import { ApiError } from "./api-client";
import { errorBody, validationIssues } from "./api-error-body";

describe("validationIssues", () => {
  const issues = [{ path: "categoryId", message: "Pick an expense category" }];

  it.each([400, 422])("reads issues from a %i response", (status) => {
    const error = new ApiError("x", "http", status, errorBody("Invalid", issues));
    expect(validationIssues(error)).toEqual(issues);
  });

  it.each([
    ["a 500", new ApiError("x", "http", 500, errorBody("Boom", issues))],
    ["a network error", new ApiError("x", "network", 0)],
    ["a body of the wrong shape", new ApiError("x", "http", 422, "nope")],
    ["a plain error", new Error("x")],
  ])("returns nothing for %s", (_, error) => {
    expect(validationIssues(error)).toEqual([]);
  });
});
