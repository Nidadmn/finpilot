import { describe, expect, it } from "vitest";
import { ApiError } from "./api-client";
import { describeError } from "./describe-error";

describe("describeError", () => {
  it.each([
    [new ApiError("x", "network", 0), /reach the server/],
    [new ApiError("x", "invalid-response", 200), /couldn't read/],
    [new ApiError("x", "http", 404), /couldn't find/],
    [new ApiError("x", "http", 400), /not valid/],
    [new ApiError("x", "http", 503), /server had a problem/],
    [new Error("boom"), /Something went wrong/],
    ["a string", /Something went wrong/],
  ])("describes %o", (error, expected) => {
    expect(describeError(error)).toMatch(expected);
  });
});
