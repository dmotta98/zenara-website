import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { updateSession } from "./middleware";

const { getUserMock, createServerClientMock } = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  createServerClientMock: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: (...args: unknown[]) => {
    createServerClientMock(...args);
    return { auth: { getUser: getUserMock } };
  },
}));

function makeRequest(path: string) {
  return new NextRequest(new URL(path, "https://zenara.uy"));
}

describe("updateSession (middleware)", () => {
  const env = {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    getUserMock.mockReset();
    createServerClientMock.mockReset();
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = env.url;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = env.key;
  });

  it("redirects an anonymous request away from /portal to /ingresar", async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });

    const res = await updateSession(makeRequest("/portal"));

    expect(res.status).toBe(307);
    const location = new URL(res.headers.get("location")!);
    expect(location.pathname).toBe("/ingresar");
    expect(location.searchParams.get("next")).toBe("/portal");
  });

  it("lets a signed-in request through to /portal", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "auth-1" } } });

    const res = await updateSession(makeRequest("/portal"));

    expect(res.status).toBe(200);
  });

  it("doesn't touch public pages regardless of session state", async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });

    const res = await updateSession(makeRequest("/servicios"));

    expect(res.status).toBe(200);
  });

  it("degrades to pass-through if Supabase public env vars aren't configured", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const res = await updateSession(makeRequest("/portal"));

    expect(res.status).toBe(200);
    expect(createServerClientMock).not.toHaveBeenCalled();
  });

  it("salvages a magic-link code that lands on the wrong path (e.g. Supabase's Site URL fallback)", async () => {
    const res = await updateSession(makeRequest("/?code=abc123"));

    expect(res.status).toBe(307);
    const location = new URL(res.headers.get("location")!);
    expect(location.pathname).toBe("/auth/callback");
    expect(location.searchParams.get("code")).toBe("abc123");
    // Never even gets to the getUser() check — this redirect short-circuits first.
    expect(getUserMock).not.toHaveBeenCalled();
  });

  it("doesn't touch /auth/callback itself even though it also has a code param", async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });

    const res = await updateSession(makeRequest("/auth/callback?code=abc123"));

    expect(res.status).toBe(200);
  });
});
