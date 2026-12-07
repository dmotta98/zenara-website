import { describe, expect, it } from "vitest";
import {
  compareNames,
  describeKey,
  envFileFindings,
  latestVersionId,
} from "./lib/env-audit.mjs";

const registry = {
  prod: { supabaseRef: "prodref", workerName: "w", siteUrl: "https://p" },
  desa: { supabaseRef: "desaref", workerName: "w-desa", siteUrl: "https://d" },
};

function jwt(payload: object) {
  const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${enc({ alg: "HS256" })}.${enc(payload)}.signature`;
}

describe("describeKey", () => {
  it("derives ref and role from a legacy JWT key", () => {
    expect(describeKey(jwt({ ref: "prodref", role: "service_role" }))).toEqual({
      kind: "jwt",
      ref: "prodref",
      role: "service_role",
    });
  });

  it("recognises new-style secret and publishable keys without a ref", () => {
    expect(describeKey("sb_secret_abc")).toEqual({ kind: "sb_secret", ref: null });
    expect(describeKey("sb_publishable_abc")).toEqual({ kind: "sb_publishable", ref: null });
  });

  it("returns unknown for malformed input and never echoes it", () => {
    const result = describeKey("not-a-key.%%%.x");
    expect(result).toEqual({ kind: "unknown", ref: null });
    expect(JSON.stringify(result)).not.toContain("not-a-key");
  });
});

describe("compareNames", () => {
  it("marks expected names OK or MISSING and lists extras", () => {
    expect(compareNames(["A", "B"], ["B", "C"])).toEqual([
      { name: "A", status: "MISSING" },
      { name: "B", status: "OK" },
      { name: "C", status: "EXTRA" },
    ]);
  });

  it("treats intentionally-unset names as OK when absent and flags them when present", () => {
    const unset = { T: "until Unit 4b" };
    expect(compareNames([], [], unset)).toEqual([{ name: "T", status: "OK (unset: until Unit 4b)" }]);
    expect(compareNames([], ["T"], unset)).toEqual([{ name: "T", status: "SET (expected unset: until Unit 4b)" }]);
  });
});

describe("latestVersionId", () => {
  it("picks the most recently created version regardless of order", () => {
    const versions = [
      { id: "old", metadata: { created_on: "2026-12-07T10:00:00Z" } },
      { id: "new", metadata: { created_on: "2026-12-07T12:00:00Z" } },
      { id: "mid", metadata: { created_on: "2026-12-07T11:00:00Z" } },
    ];
    expect(latestVersionId(versions)).toBe("new");
    expect(latestVersionId([])).toBeNull();
  });
});

describe("envFileFindings", () => {
  it("returns no findings when every derived ref matches the env", () => {
    const facts = {
      SUPABASE_URL: { length: 40, ref: "desaref" },
      SUPABASE_SERVICE_ROLE_KEY: { length: 40, key: { kind: "sb_secret", ref: null } },
    };
    expect(envFileFindings("desa", facts, registry)).toEqual([]);
  });

  it("flags URL and key refs that belong to another env", () => {
    const facts = {
      NEXT_PUBLIC_SUPABASE_URL: { length: 40, ref: "prodref" },
      SUPABASE_SERVICE_ROLE_KEY: { length: 200, key: { kind: "jwt", ref: "prodref", role: "service_role" } },
    };
    const findings = envFileFindings("desa", facts, registry);
    expect(findings).toHaveLength(2);
    expect(findings.join("\n")).toMatch(/NEXT_PUBLIC_SUPABASE_URL.*prodref.*desaref/);
    expect(findings.join("\n")).toMatch(/SUPABASE_SERVICE_ROLE_KEY.*prodref/);
  });

  it("flags a URL that is set but not a Supabase project URL", () => {
    const facts = { SUPABASE_URL: { length: 10, ref: null } };
    expect(envFileFindings("prod", facts, registry).join("\n")).toMatch(/SUPABASE_URL.*not a Supabase project URL/);
  });
});
