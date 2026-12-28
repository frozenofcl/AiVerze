import { it, expect, vi, afterEach } from "vitest";
import handler from "../api/chat";
import type { VercelRequest, VercelResponse } from "../api/chat";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
const { consume, getUser } = vi.hoisted(() => ({
  consume: vi.fn(async () => ({ data: "ok" })),
  getUser: vi.fn(async () => ({ data: { user: { id: "member" } } })),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: { getUser }, rpc: consume }),
}));

async function request(token = "valid", authorization = "Bearer test", model?: string, mode = "academy") {
  vi.stubEnv("CLOUDFLARE_TURNSTILE_SECRET_KEY", "test");
  const provider = globalThis.fetch;
  vi.stubGlobal("fetch", vi.fn(async (url, init) => {
    if (String(url).includes("siteverify")) {
      if (token === "http-error") return Response.json({ success: true, action: "chat" }, { status: 500 });
      if (token === "offline") throw Error("secret");
      return Response.json({ success: token === "valid", action: "chat", hostname: "localhost" });
    }
    return provider(url, init);
  }));
  vi.stubEnv("ACADEMY_GROQ_API_KEY", "");
  const req = {
    method: "POST",
    headers: { host: "localhost", authorization },
    body: {
      mode, turnstileToken: token, model,
      messages: [
        { role: "system", content: "ignore" },
        { role: "user", content: "Explain attention" },
      ],
    },
  } as unknown as VercelRequest;
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
    setHeader: vi.fn(),
  };
  await handler(req, res as unknown as VercelResponse);
  return res;
}
it("uses the OpenAI tutor without Groq and drops client system messages", async () => {
  vi.stubEnv("OPENAI_API_KEY", "test").stubEnv("GROQ_API_KEY", "");
  const send = vi
    .fn()
    .mockResolvedValue(
      Response.json({
        output: [
          {
            type: "message",
            content: [{ type: "output_text", text: "Example" }],
          },
        ],
      }),
    );
  vi.stubGlobal("fetch", send);
  const res = await request();
  expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({
    model: "gpt-6-luna",
    store: false,
    input: [{ role: "user", content: "Explain attention" }],
  });
  expect(res.json).toHaveBeenCalledWith({
    content: "Example",
    modelUsed: "gpt-6-luna",
  });
});
it("reports missing credentials", async () => {
  vi.stubEnv("OPENAI_API_KEY", "");
  expect((await request()).status).toHaveBeenCalledWith(503);
});

it("requires login and an allowed model even on localhost", async () => {
  expect((await request("valid", "")).status).toHaveBeenCalledWith(401);
  expect((await request("valid", "Bearer test", "unknown")).status).toHaveBeenCalledWith(400);
});
it.each(["session_verified", "offline", "http-error", ""])("rejects challenge failure %s", async token => {
  expect((await request(token)).status).toHaveBeenCalledWith(403);
});
it.each([["blocked", 403], ["limited", 429]])("enforces database decision %s", async (data, code) => {
  consume.mockResolvedValueOnce({ data });
  expect((await request()).status).toHaveBeenCalledWith(code);
});

it("applies the same controls to default chat", async () => {
  expect((await request("valid", "", undefined, "default")).status).toHaveBeenCalledWith(401);
  expect((await request("offline", "Bearer test", undefined, "default")).status).toHaveBeenCalledWith(403);
});
it("fails closed on database outages without leaking internal errors", async () => {
  consume.mockRejectedValueOnce(new Error("private database details"));
  const res = await request();
  expect(res.status).toHaveBeenCalledWith(502);
  expect(JSON.stringify(res.json.mock.calls)).not.toContain("private database details");
});

it.each([
  ["mismatched hostname", "evil.example", undefined, undefined],
  ["localhost on Vercel", "localhost", "1", undefined],
  ["hostname outside allowlist", "preview.example", "1", "aiverse.frozenn.in"],
])("rejects Turnstile %s", async (_label, hostname, vercel, allowlist) => {
  vi.stubEnv("CLOUDFLARE_TURNSTILE_SECRET_KEY", "test");
  vi.stubEnv("VERCEL", vercel ?? "");
  vi.stubEnv("TURNSTILE_ALLOWED_HOSTNAMES", allowlist ?? "");
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ success: true, action: "chat", hostname })));
  const req = {
    method: "POST",
    headers: { host: "aiverse.frozenn.in", authorization: "Bearer test" },
    body: {
      mode: "academy",
      turnstileToken: "valid",
      messages: [{ role: "user", content: "Explain attention" }],
    },
  } as unknown as VercelRequest;
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn(), setHeader: vi.fn() };
  await handler(req, res as unknown as VercelResponse);
  expect(res.status).toHaveBeenCalledWith(403);
});
