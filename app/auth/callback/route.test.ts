import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSupabaseSessionClient } from "@/lib/supabase/server-session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server-session", () => ({
  getSupabaseSessionClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

function makeSessionClient(exchangeResult: { user: { id: string; email?: string } | null; error: unknown }) {
  const exchangeCodeForSession = vi.fn().mockResolvedValue({
    data: { user: exchangeResult.user },
    error: exchangeResult.error,
  });
  return { auth: { exchangeCodeForSession } } as never;
}

function makeAdminClient({
  existingByAuthId = null as { id: string } | null,
  existingByEmail = null as { id: string } | null,
} = {}) {
  const update = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) });
  const insert = vi.fn().mockResolvedValue({ error: null });

  // Two distinct `.eq(...).maybeSingle()` lookups happen in order: by auth_user_id, then by email.
  const calls: unknown[][] = [];
  const maybeSingleQueue = [existingByAuthId, existingByEmail];

  const from = vi.fn(() => {
    const chain = {
      select: vi.fn(() => chain),
      eq: vi.fn((...args: unknown[]) => {
        calls.push(args);
        return chain;
      }),
      is: vi.fn(() => chain),
      maybeSingle: vi.fn(() => Promise.resolve({ data: maybeSingleQueue.shift() ?? null, error: null })),
      update,
      insert,
    };
    return chain;
  });

  return { client: { from } as never, update, insert };
}

async function callCallback(url: string) {
  const { GET } = await import("./route");
  return GET(new Request(url));
}

describe("GET /auth/callback", () => {
  beforeEach(() => {
    vi.mocked(getSupabaseSessionClient).mockReset();
    vi.mocked(getSupabaseServerClient).mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("redirects to /ingresar with an error if there's no code", async () => {
    const res = await callCallback("https://zenara.uy/auth/callback");

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://zenara.uy/ingresar?error=missing_code");
    expect(getSupabaseSessionClient).not.toHaveBeenCalled();
  });

  it("redirects to /ingresar with an error if the code exchange fails", async () => {
    vi.mocked(getSupabaseSessionClient).mockResolvedValue(
      makeSessionClient({ user: null, error: { message: "invalid code" } })
    );

    const res = await callCallback("https://zenara.uy/auth/callback?code=bad");

    expect(res.headers.get("location")).toBe("https://zenara.uy/ingresar?error=invalid_link");
  });

  it("does nothing to clients when the auth user is already linked", async () => {
    vi.mocked(getSupabaseSessionClient).mockResolvedValue(
      makeSessionClient({ user: { id: "auth-1", email: "ana@example.com" }, error: null })
    );
    const { client, update, insert } = makeAdminClient({ existingByAuthId: { id: "client-1" } });
    vi.mocked(getSupabaseServerClient).mockReturnValue(client);

    const res = await callCallback("https://zenara.uy/auth/callback?code=ok");

    expect(res.headers.get("location")).toBe("https://zenara.uy/portal");
    expect(update).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it("links an existing clients row (matched by email) instead of creating a duplicate", async () => {
    vi.mocked(getSupabaseSessionClient).mockResolvedValue(
      makeSessionClient({ user: { id: "auth-1", email: "ana@example.com" }, error: null })
    );
    const { client, update, insert } = makeAdminClient({ existingByEmail: { id: "client-1" } });
    vi.mocked(getSupabaseServerClient).mockReturnValue(client);

    await callCallback("https://zenara.uy/auth/callback?code=ok&next=%2Fportal");

    expect(update).toHaveBeenCalledWith({ auth_user_id: "auth-1" });
    expect(insert).not.toHaveBeenCalled();
  });

  it("creates a new clients row when nothing matches (first-ever login)", async () => {
    vi.mocked(getSupabaseSessionClient).mockResolvedValue(
      makeSessionClient({ user: { id: "auth-1", email: "nueva@example.com" }, error: null })
    );
    const { client, insert } = makeAdminClient();
    vi.mocked(getSupabaseServerClient).mockReturnValue(client);

    await callCallback("https://zenara.uy/auth/callback?code=ok");

    expect(insert).toHaveBeenCalledWith({
      auth_user_id: "auth-1",
      full_name: "nueva@example.com",
      email: "nueva@example.com",
      source: "portal",
    });
  });

  it("defaults the post-login redirect to /portal when no next param is given", async () => {
    vi.mocked(getSupabaseSessionClient).mockResolvedValue(
      makeSessionClient({ user: { id: "auth-1", email: "ana@example.com" }, error: null })
    );
    const { client } = makeAdminClient({ existingByAuthId: { id: "client-1" } });
    vi.mocked(getSupabaseServerClient).mockReturnValue(client);

    const res = await callCallback("https://zenara.uy/auth/callback?code=ok");

    expect(res.headers.get("location")).toBe("https://zenara.uy/portal");
  });

  it("still redirects the user in even if linking the clients row throws", async () => {
    vi.mocked(getSupabaseSessionClient).mockResolvedValue(
      makeSessionClient({ user: { id: "auth-1", email: "ana@example.com" }, error: null })
    );
    vi.mocked(getSupabaseServerClient).mockImplementation(() => {
      throw new Error("Supabase env vars missing");
    });

    const res = await callCallback("https://zenara.uy/auth/callback?code=ok");

    expect(res.headers.get("location")).toBe("https://zenara.uy/portal");
  });
});
