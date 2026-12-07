import { describe, expect, it, vi } from "vitest";
import { extractChunkPaths, runSmoke } from "./lib/smoke.mjs";

const registry = {
  desa: { supabaseRef: "desaref", workerName: "w-desa", siteUrl: "https://desa.example" },
  prod: { supabaseRef: "prodref", workerName: "w-prod", siteUrl: "https://prod.example" },
};

type Route = { status?: number; body?: string; location?: string };

function fakeFetch(routes: Record<string, Route>) {
  return vi.fn(async (url: string) => {
    const path = new URL(url).pathname + new URL(url).search;
    const route = routes[path] ?? { status: 404, body: "" };
    const headers = new Headers();
    if (route.location) headers.set("location", route.location);
    return new Response(route.body ?? "", { status: route.status ?? 200, headers });
  });
}

function healthyRoutes(ownRef: string, extra: Record<string, Route> = {}): Record<string, Route> {
  return {
    "/": { body: '<script src="/_next/static/chunks/a.js"></script>' },
    "/servicios": {},
    "/turnos": {},
    "/contacto": {},
    "/ingresar": { body: '<script src="/_next/static/chunks/b-123.js"></script>' },
    "/portal": { status: 307, location: "https://desa.example/ingresar?next=%2Fportal" },
    "/api/keepalive": { status: 401 },
    "/_next/static/chunks/a.js": { body: "noise" },
    "/_next/static/chunks/b-123.js": { body: `https://${ownRef}.supabase.co` },
    ...extra,
  };
}

describe("extractChunkPaths", () => {
  it("returns unique chunk paths from HTML", () => {
    const html =
      '<script src="/_next/static/chunks/a.js"></script><link href="/_next/static/chunks/a.js">' +
      '"/_next/static/chunks/app/page-9f.js" /_next/static/css/x.css';
    expect(extractChunkPaths(html)).toEqual([
      "/_next/static/chunks/a.js",
      "/_next/static/chunks/app/page-9f.js",
    ]);
  });
});

describe("runSmoke", () => {
  it("passes when routes, redirect, keepalive and refs are as expected", async () => {
    const fetch = fakeFetch(healthyRoutes("desaref"));
    const result = await runSmoke("desa", { registry, fetch });
    expect(result.failures).toEqual([]);
    expect(result.ok).toBe(true);
    expect(fetch).toHaveBeenCalledWith("https://desa.example/portal", expect.objectContaining({ redirect: "manual" }));
  });

  it("fails when a public route is not 200", async () => {
    const fetch = fakeFetch(healthyRoutes("desaref", { "/turnos": { status: 500 } }));
    const result = await runSmoke("desa", { registry, fetch });
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toMatch(/\/turnos.*500/);
  });

  it("fails when /portal does not redirect to /ingresar", async () => {
    const fetch = fakeFetch(healthyRoutes("desaref", { "/portal": { status: 200 } }));
    const result = await runSmoke("desa", { registry, fetch });
    expect(result.failures.join("\n")).toMatch(/\/portal/);
  });

  it("fails when keepalive is reachable without a secret", async () => {
    const fetch = fakeFetch(healthyRoutes("desaref", { "/api/keepalive": { status: 200 } }));
    const result = await runSmoke("desa", { registry, fetch });
    expect(result.failures.join("\n")).toMatch(/keepalive/);
  });

  it("fails when the own Supabase ref is missing from the bundle", async () => {
    const fetch = fakeFetch(healthyRoutes("nothing"));
    const result = await runSmoke("desa", { registry, fetch });
    expect(result.failures.join("\n")).toMatch(/desaref.*not found/);
  });

  it("fails when the other env's Supabase ref leaks into the bundle", async () => {
    const fetch = fakeFetch(
      healthyRoutes("desaref", { "/_next/static/chunks/a.js": { body: "prodref" } }),
    );
    const result = await runSmoke("desa", { registry, fetch });
    expect(result.failures.join("\n")).toMatch(/prodref.*found/);
  });

  it("records a failure instead of throwing when fetch rejects", async () => {
    const fetch = vi.fn(async () => {
      throw new Error("network down");
    });
    const result = await runSmoke("prod", { registry, fetch });
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toMatch(/network down/);
  });

  it("rejects an unknown env", async () => {
    await expect(runSmoke("staging", { registry, fetch: vi.fn() })).rejects.toThrow(/unknown env/);
  });
});
