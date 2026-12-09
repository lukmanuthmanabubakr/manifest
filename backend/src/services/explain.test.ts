import { beforeEach, describe, expect, it, vi } from "vitest";

const { explain } = vi.hoisted(() => ({ explain: vi.fn() }));

// The AI, cache, database and logger are replaced so the test runs offline.
vi.mock("../ai/index.js", () => ({ extractionProvider: { explain } }));
vi.mock("../ai/cache.js", () => ({
  cacheKey: (task: string) => task,
  cached: async (
    _hash: string,
    _key: string,
    compute: () => Promise<unknown>,
  ) => ({
    result: await compute(),
    hit: false,
  }),
}));
vi.mock("../lib/prisma.js", () => ({ prisma: {} }));
vi.mock("../lib/logger.js", () => ({ logger: { warn: vi.fn() } }));

import { polish } from "./explain.js";

const input = { draft: "TEMPLATE TEXT", expected: "9230.5", found: "9599.72" };

describe("polish", () => {
  beforeEach(() => {
    explain.mockReset();
  });

  it("uses the AI wording when it keeps the numbers", async () => {
    const text =
      "The packing list shows 9,230.5 kg but the bill of lading shows 9599.72 kg, so please check.";
    explain.mockResolvedValue({ text, usage: null });
    expect(await polish(input)).toBe(text);
  });

  it("falls back to the template when the AI call fails", async () => {
    explain.mockImplementation(async () => {
      throw new Error("503 high demand");
    });
    expect(await polish(input)).toBe("TEMPLATE TEXT");
  });

  it("falls back when the AI drops one of the numbers", async () => {
    explain.mockResolvedValue({
      text: "The two weights are different, please check which one is right.",
      usage: null,
    });
    expect(await polish(input)).toBe("TEMPLATE TEXT");
  });

  it("falls back when the AI adds a link", async () => {
    explain.mockResolvedValue({
      text: "Weights 9230.5 and 9599.72 differ, see https://example.com for details on this.",
      usage: null,
    });
    expect(await polish(input)).toBe("TEMPLATE TEXT");
  });
});
