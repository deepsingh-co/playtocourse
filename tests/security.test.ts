import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
    set: () => undefined,
  })),
}));

import { burnPasswordTime, hashPassword, verifyPassword, BCRYPT_ROUNDS } from "@/lib/auth/password";
import { constantTimeEqual, hasValidOrigin, isJsonRequest } from "@/lib/auth/csrf";

describe("password hashing", () => {
  it("uses bcrypt cost 12 and verifies correctly", async () => {
    expect(BCRYPT_ROUNDS).toBe(12);
    const hash = await hashPassword("PlayToCourse#2026");
    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    expect(hash).not.toContain("PlayToCourse#2026");
    expect(await verifyPassword("PlayToCourse#2026", hash)).toBe(true);
    expect(await verifyPassword("PlayToCourse#2027", hash)).toBe(false);
    expect(await verifyPassword("PlayToCourse#2026", "not-a-hash")).toBe(false);
  }, 20_000);

  it("burnPasswordTime resolves even without a real user", async () => {
    await expect(burnPasswordTime("anything")).resolves.toBeUndefined();
  }, 20_000);
});

describe("constantTimeEqual", () => {
  it("compares equal strings", () => {
    expect(constantTimeEqual("abc123", "abc123")).toBe(true);
    expect(constantTimeEqual("abc123", "abc124")).toBe(false);
    expect(constantTimeEqual("abc", "abcd")).toBe(false);
    expect(constantTimeEqual("", "")).toBe(false);
    expect(constantTimeEqual("abc", "")).toBe(false);
  });
});

function request(headers: Record<string, string>, url = "https://playtocourse.com/api/notes"): Request {
  return new Request(url, { method: "POST", headers });
}

describe("hasValidOrigin", () => {
  it("accepts same-origin requests with a matching Host header", () => {
    expect(hasValidOrigin(request({ host: "playtocourse.com", origin: "https://playtocourse.com" }))).toBe(true);
    expect(hasValidOrigin(request({ host: "localhost:3000", origin: "http://localhost:3000" }))).toBe(true);
  });

  it("prefers x-forwarded-host when behind a proxy", () => {
    const req = request({
      host: "internal:3000",
      "x-forwarded-host": "playtocourse.com, proxy.internal",
      origin: "https://playtocourse.com",
    });
    expect(hasValidOrigin(req)).toBe(true);
  });

  it("rejects cross-origin, missing, malformed or spoofed origins", () => {
    expect(hasValidOrigin(request({ host: "playtocourse.com" }))).toBe(false);
    expect(hasValidOrigin(request({ host: "playtocourse.com", origin: "null" }))).toBe(false);
    expect(hasValidOrigin(request({ host: "playtocourse.com", origin: "not a url" }))).toBe(false);
    expect(hasValidOrigin(request({ host: "playtocourse.com", origin: "https://evil.com" }))).toBe(false);
    expect(hasValidOrigin(request({ host: "playtocourse.com", origin: "https://playtocourse.com.evil.com" }))).toBe(false);
    expect(hasValidOrigin(request({ host: "playtocourse.com", origin: "http://playtocourse.com" }))).toBe(true);
    expect(hasValidOrigin(request({ origin: "https://playtocourse.com" }))).toBe(false);
  });
});

describe("isJsonRequest", () => {
  it("accepts application/json with optional parameters", () => {
    expect(isJsonRequest(request({ "content-type": "application/json" }))).toBe(true);
    expect(isJsonRequest(request({ "content-type": "Application/JSON; charset=utf-8" }))).toBe(true);
  });

  it("rejects form posts, plain text and missing content types", () => {
    expect(isJsonRequest(request({ "content-type": "application/x-www-form-urlencoded" }))).toBe(false);
    expect(isJsonRequest(request({ "content-type": "text/plain" }))).toBe(false);
    expect(isJsonRequest(request({ "content-type": "multipart/form-data; boundary=x" }))).toBe(false);
    expect(isJsonRequest(request({}))).toBe(false);
  });
});
