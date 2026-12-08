import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { registry, refFromSupabaseUrl } from "./lib/environments.mjs";

function readWrangler() {
  const raw = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  const stripped = raw
    .split("\n")
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n");
  return JSON.parse(stripped);
}

describe("environment registry", () => {
  it("defines exactly prod and desa", () => {
    expect(Object.keys(registry).sort()).toEqual(["desa", "prod"]);
  });

  it("maps each env to its Supabase ref and Worker name", () => {
    expect(registry.prod).toEqual({
      supabaseRef: "dtknnvtljxurtdsqpykj",
      workerName: "zenara-website",
      siteUrl: "https://zenara-website.mottadie-go.workers.dev",
    });
    expect(registry.desa).toEqual({
      supabaseRef: "ndymelzwvucjbwdmfwhq",
      workerName: "zenara-website-desa",
      siteUrl: "https://zenara-website-desa.mottadie-go.workers.dev",
    });
  });

  it("never shares a ref or Worker name between envs", () => {
    expect(registry.prod.supabaseRef).not.toBe(registry.desa.supabaseRef);
    expect(registry.prod.workerName).not.toBe(registry.desa.workerName);
    expect(registry.prod.siteUrl).not.toBe(registry.desa.siteUrl);
  });
});

describe("refFromSupabaseUrl", () => {
  it("extracts the ref from a valid project URL", () => {
    expect(refFromSupabaseUrl("https://dtknnvtljxurtdsqpykj.supabase.co")).toBe(
      "dtknnvtljxurtdsqpykj",
    );
    expect(refFromSupabaseUrl("https://ndymelzwvucjbwdmfwhq.supabase.co/")).toBe(
      "ndymelzwvucjbwdmfwhq",
    );
  });

  it.each([
    undefined,
    "",
    "not a url",
    "http://abc.supabase.co",
    "https://example.com",
    "https://a.b.supabase.co",
    "https://supabase.co",
  ])("returns null for invalid input %j", (value) => {
    expect(refFromSupabaseUrl(value)).toBeNull();
  });
});

describe("wrangler.jsonc consistency", () => {
  const wrangler = readWrangler();

  it("keeps the top level as the prod Worker", () => {
    expect(wrangler.name).toBe(registry.prod.workerName);
  });

  it("sets APP_ENV=prod in the top-level vars", () => {
    expect(wrangler.vars.APP_ENV).toBe("prod");
  });

  it("keeps only APP_ENV in the top-level vars (NEXT_PUBLIC_* come from Build variables)", () => {
    expect(wrangler.vars).toEqual({ APP_ENV: "prod" });
  });

  it("names the desa Worker from the registry", () => {
    expect(wrangler.env.desa.name).toBe(registry.desa.workerName);
  });

  it("sets APP_ENV=desa for env.desa", () => {
    expect(wrangler.env.desa.vars.APP_ENV).toBe("desa");
  });
});
