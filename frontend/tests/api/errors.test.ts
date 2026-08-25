import { describe, expect, it } from "vitest";

import { AuthenticationError, ServerError, ValidationError, createHttpError } from "../../lib/api";

describe("createHttpError", () => {
  it("maps known FastAPI status codes to typed errors", () => {
    expect(createHttpError(401, { detail: "Unauthorized" })).toBeInstanceOf(AuthenticationError);
    expect(createHttpError(422, { detail: [{ msg: "Invalid value" }] })).toBeInstanceOf(ValidationError);
    expect(createHttpError(503, { detail: "Unavailable" })).toBeInstanceOf(ServerError);
  });
});
