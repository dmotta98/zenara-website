import { describe, expect, it, vi } from "vitest";
import { registry } from "./lib/environments.mjs";
import {
  applyMigrations,
  pgClientConfig,
  planMigrations,
  refFromDbUrl,
  resolveTarget,
  selectMigrationFiles,
} from "./lib/migrations.mjs";

const desaRef = registry.desa.supabaseRef;
const prodRef = registry.prod.supabaseRef;
const poolerUrl = (ref: string) =>
  `postgresql://postgres.${ref}:pw@aws-0-us-east-1.pooler.supabase.com:5432/postgres`;
const directUrl = (ref: string) => `postgresql://postgres:pw@db.${ref}.supabase.co:5432/postgres`;

describe("refFromDbUrl", () => {
  it("extracts the ref from a pooler URL", () => {
    expect(refFromDbUrl(poolerUrl(desaRef))).toBe(desaRef);
  });

  it("extracts the ref from a direct URL", () => {
    expect(refFromDbUrl(directUrl(prodRef))).toBe(prodRef);
  });

  it("returns null for garbage or non-Supabase URLs", () => {
    expect(refFromDbUrl("not a url")).toBeNull();
    expect(refFromDbUrl("postgresql://postgres:pw@localhost:5432/postgres")).toBeNull();
    expect(refFromDbUrl(undefined)).toBeNull();
  });
});

describe("resolveTarget", () => {
  it("resolves the URL for a matching env", () => {
    const url = poolerUrl(desaRef);
    expect(resolveTarget({ SUPABASE_DB_URL: url, MIGRATE_ENV: "desa" }, registry)).toEqual({
      dbUrl: url,
      env: "desa",
    });
  });

  it("throws when the URL is missing", () => {
    expect(() => resolveTarget({ MIGRATE_ENV: "desa" }, registry)).toThrow(/SUPABASE_DB_URL/);
  });

  it("throws when MIGRATE_ENV is missing or unknown", () => {
    const url = poolerUrl(desaRef);
    expect(() => resolveTarget({ SUPABASE_DB_URL: url }, registry)).toThrow(/MIGRATE_ENV/);
    expect(() =>
      resolveTarget({ SUPABASE_DB_URL: url, MIGRATE_ENV: "staging" }, registry),
    ).toThrow(/MIGRATE_ENV/);
  });

  it("throws when the URL ref does not match the env (desa run cannot hit prod)", () => {
    expect(() =>
      resolveTarget({ SUPABASE_DB_URL: poolerUrl(prodRef), MIGRATE_ENV: "desa" }, registry),
    ).toThrow(/does not match/);
    expect(() =>
      resolveTarget({ SUPABASE_DB_URL: "garbage", MIGRATE_ENV: "prod" }, registry),
    ).toThrow(/does not match/);
  });
});

describe("selectMigrationFiles", () => {
  it("keeps only .sql files, sorted", () => {
    expect(selectMigrationFiles(["0002_b.sql", "README.md", "0001_a.sql"])).toEqual([
      "0001_a.sql",
      "0002_b.sql",
    ]);
  });
});

describe("planMigrations", () => {
  it("returns only files not yet applied", () => {
    expect(planMigrations(["0001.sql", "0002.sql"], new Set(["0001.sql"]))).toEqual(["0002.sql"]);
  });

  it("is idempotent when everything is applied", () => {
    expect(planMigrations(["0001.sql"], new Set(["0001.sql"]))).toEqual([]);
  });
});

describe("applyMigrations", () => {
  const readSql = (f: string) => `sql:${f}`;

  it("runs begin, sql, insert, commit per file in order", async () => {
    const client = { query: vi.fn().mockResolvedValue({}) };
    await applyMigrations(client, ["0001.sql"], readSql, () => {});
    expect(client.query.mock.calls).toEqual([
      ["begin"],
      ["sql:0001.sql"],
      ["insert into _migrations (name) values ($1)", ["0001.sql"]],
      ["commit"],
    ]);
  });

  it("rolls back and rethrows on failure, without applying later files", async () => {
    const boom = new Error("boom");
    const client = {
      query: vi.fn(async (sql: string) => {
        if (sql === "sql:0001.sql") throw boom;
        return {};
      }),
    };
    await expect(
      applyMigrations(client, ["0001.sql", "0002.sql"], readSql, () => {}),
    ).rejects.toBe(boom);
    const sqls = client.query.mock.calls.map((c) => c[0]);
    expect(sqls).toEqual(["begin", "sql:0001.sql", "rollback"]);
  });
});

describe("pgClientConfig", () => {
  const ca = "-----BEGIN CERTIFICATE-----\nx\n-----END CERTIFICATE-----\n";

  it("verifies the server certificate against the given CA", () => {
    expect(pgClientConfig(poolerUrl(desaRef), ca)).toEqual({
      connectionString: poolerUrl(desaRef),
      ssl: { ca, rejectUnauthorized: true },
    });
  });

  it.each(["sslmode=require", "ssl=true", "sslrootcert=x.crt", "sslmode=no-verify"])(
    "rejects a URL with %s (pg would override the verified ssl config)",
    (param) => {
      expect(() => pgClientConfig(`${poolerUrl(desaRef)}?${param}`, ca)).toThrow(/remove/);
    },
  );

  it("rejects an empty CA", () => {
    expect(() => pgClientConfig(poolerUrl(desaRef), "")).toThrow(/CA/);
  });
});
