import { describe, expect, it, vi } from "vitest";
import { registry } from "./lib/environments.mjs";
import { verifyAnonKeyAgainstProject } from "./lib/env-guard.mjs";

const prodRef = registry.prod.supabaseRef;
const env = () => ({
  NEXT_PUBLIC_APP_ENV: "prod",
  NEXT_PUBLIC_SUPABASE_URL: `https://${prodRef}.supabase.co`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_FAKEKEY123",
});
const res = (status: number) => ({ status, ok: status >= 200 && status < 300 }) as Response;

describe("verifyAnonKeyAgainstProject", () => {
  it("passes on 200 and calls /auth/v1/settings with the apikey header", async () => {
    const fetchFn = vi.fn().mockResolvedValue(res(200));
    await expect(verifyAnonKeyAgainstProject(env(), fetchFn)).resolves.toBeUndefined();
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe(`https://${prodRef}.supabase.co/auth/v1/settings`);
    expect(init.headers.apikey).toBe("sb_publishable_FAKEKEY123");
    expect(init.signal).toBeDefined();
  });

  it("fails on 401 naming env and ref, never the key", async () => {
    const fetchFn = vi.fn().mockResolvedValue(res(401));
    const err = await verifyAnonKeyAgainstProject(env(), fetchFn).catch((e) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toContain("prod");
    expect(err.message).toContain(prodRef);
    expect(err.message).not.toContain("FAKEKEY123");
    expect(err.message).not.toContain("\n");
  });

  it("fails closed on network error with a retry message", async () => {
    const fetchFn = vi.fn().mockRejectedValue(new Error("boom FAKEKEY123"));
    const err = await verifyAnonKeyAgainstProject(env(), fetchFn).catch((e) => e);
    expect(err.message).toContain("could not verify anon key against Supabase; retry the build");
    expect(err.message).not.toContain("FAKEKEY123");
  });

  it("skips the network when ENV_GUARD_SKIP_NETWORK=1", async () => {
    const fetchFn = vi.fn();
    await verifyAnonKeyAgainstProject({ ...env(), ENV_GUARD_SKIP_NETWORK: "1" }, fetchFn);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
