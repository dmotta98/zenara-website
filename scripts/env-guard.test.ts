import { describe, expect, it } from "vitest";
import { registry } from "./lib/environments.mjs";
import { assertBuildEnv } from "./lib/env-guard.mjs";

const desaRef = registry.desa.supabaseRef;
const prodRef = registry.prod.supabaseRef;

const b64url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
// Fake, unsigned JWT: header.payload.signature. Never a real key.
const fakeJwt = (payload: object) =>
  `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url(payload)}.fake-signature`;
const url = (ref: string) => `https://${ref}.supabase.co`;

const prodEnv = () => ({
  NEXT_PUBLIC_APP_ENV: "prod",
  NEXT_PUBLIC_SUPABASE_URL: url(prodRef),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: fakeJwt({ iss: "supabase", ref: prodRef, role: "anon" }),
});
const desaEnv = () => ({
  NEXT_PUBLIC_APP_ENV: "desa",
  NEXT_PUBLIC_SUPABASE_URL: url(desaRef),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_FAKEKEY123",
});

describe("assertBuildEnv", () => {
  it("passes the real prod config shape (JWT anon key with prod ref)", () => {
    expect(assertBuildEnv(prodEnv(), registry)).toEqual({ env: "prod", ref: prodRef });
  });

  it("passes the real desa config shape (sb_publishable_ key, no ref to check)", () => {
    expect(assertBuildEnv(desaEnv(), registry)).toEqual({ env: "desa", ref: desaRef });
  });

  it("rejects an unknown or missing NEXT_PUBLIC_APP_ENV", () => {
    expect(() => assertBuildEnv({ ...prodEnv(), NEXT_PUBLIC_APP_ENV: "staging" }, registry)).toThrow(/APP_ENV/);
    expect(() => assertBuildEnv({ ...prodEnv(), NEXT_PUBLIC_APP_ENV: undefined }, registry)).toThrow(/APP_ENV/);
  });

  it("rejects a Supabase URL whose ref belongs to another env", () => {
    expect(() => assertBuildEnv({ ...desaEnv(), NEXT_PUBLIC_SUPABASE_URL: url(prodRef) }, registry)).toThrow(/URL/);
  });

  it("rejects a missing or malformed Supabase URL", () => {
    expect(() => assertBuildEnv({ ...prodEnv(), NEXT_PUBLIC_SUPABASE_URL: undefined }, registry)).toThrow(/URL/);
    expect(() => assertBuildEnv({ ...prodEnv(), NEXT_PUBLIC_SUPABASE_URL: "https://example.com" }, registry)).toThrow(/URL/);
  });

  it("rejects a JWT anon key whose ref belongs to another env", () => {
    const key = fakeJwt({ ref: desaRef });
    expect(() => assertBuildEnv({ ...prodEnv(), NEXT_PUBLIC_SUPABASE_ANON_KEY: key }, registry)).toThrow(/anon key/);
  });

  it("rejects a JWT anon key with no ref claim or an undecodable payload", () => {
    expect(() =>
      assertBuildEnv({ ...prodEnv(), NEXT_PUBLIC_SUPABASE_ANON_KEY: fakeJwt({ role: "anon" }) }, registry),
    ).toThrow(/anon key/);
    expect(() => assertBuildEnv({ ...prodEnv(), NEXT_PUBLIC_SUPABASE_ANON_KEY: "a.!!!.c" }, registry)).toThrow(/anon key/);
  });

  it("rejects a missing anon key", () => {
    expect(() => assertBuildEnv({ ...prodEnv(), NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined }, registry)).toThrow(/anon key/);
    expect(() => assertBuildEnv({ ...prodEnv(), NEXT_PUBLIC_SUPABASE_ANON_KEY: "" }, registry)).toThrow(/anon key/);
  });

  it("rejects a non-JWT anon key that is not sb_publishable_", () => {
    expect(() => assertBuildEnv({ ...desaEnv(), NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_secret_FAKE" }, registry)).toThrow(/anon key/);
    expect(() => assertBuildEnv({ ...desaEnv(), NEXT_PUBLIC_SUPABASE_ANON_KEY: "garbage" }, registry)).toThrow(/anon key/);
  });

  it("still checks the URL ref when the anon key is sb_publishable_", () => {
    expect(() => assertBuildEnv({ ...desaEnv(), NEXT_PUBLIC_SUPABASE_URL: url(prodRef) }, registry)).toThrow(/URL/);
  });

  it("rejects WORKERS_CI_BRANCH different from the env (push-state threat)", () => {
    expect(() => assertBuildEnv({ ...prodEnv(), WORKERS_CI: "1", WORKERS_CI_BRANCH: "desa" }, registry)).toThrow(/branch/);
  });

  it("passes when WORKERS_CI_BRANCH matches the env", () => {
    expect(assertBuildEnv({ ...desaEnv(), WORKERS_CI: "1", WORKERS_CI_BRANCH: "desa" }, registry).env).toBe("desa");
  });

  it("skips the branch check when WORKERS_CI_BRANCH is absent or empty", () => {
    expect(assertBuildEnv({ ...prodEnv(), WORKERS_CI: "1" }, registry).env).toBe("prod");
    expect(assertBuildEnv({ ...prodEnv(), WORKERS_CI_BRANCH: "" }, registry).env).toBe("prod");
  });

  it("applies checks 1-3 when WORKERS_CI is unset (local build)", () => {
    expect(() => assertBuildEnv({ ...desaEnv(), NEXT_PUBLIC_SUPABASE_URL: url(prodRef) }, registry)).toThrow();
  });
});
