import { describe, expect, it } from "vitest";
import { loginErrorMessage } from "./login-error";

describe("loginErrorMessage", () => {
  it("explains an expired link from the hash", () => {
    expect(
      loginErrorMessage({
        searchParams: new URLSearchParams("error=missing_code"),
        hash: "#error=access_denied&error_code=otp_expired&error_description=raw+text",
      }),
    ).toMatch(/venció/);
  });

  it("covers invalid_link and missing_code", () => {
    for (const error of ["invalid_link", "missing_code"]) {
      expect(loginErrorMessage({ searchParams: new URLSearchParams({ error }), hash: "" })).toMatch(/link/);
    }
  });

  it("never leaks the raw error_description", () => {
    const msg = loginErrorMessage({
      searchParams: new URLSearchParams(),
      hash: "#error_code=otp_expired&error_description=SECRET+raw",
    });
    expect(msg).not.toContain("SECRET");
  });

  it("returns null when there is no error", () => {
    expect(loginErrorMessage({ searchParams: new URLSearchParams(), hash: "" })).toBeNull();
    expect(loginErrorMessage({ searchParams: new URLSearchParams("next=/portal"), hash: "#foo=bar" })).toBeNull();
  });
});
