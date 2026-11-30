import { afterEach, expect, mock, test } from "bun:test";
import { Polymarket } from ".";

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

const market = {
  id: "123", slug: "example-market", question: "Will it happen?",
  outcomes: '["No","Yes"]', outcomePrices: '["0.7","0.3"]',
  active: true, closed: false,
};

function respond(body: unknown, status = 200) {
  const request = mock(async (_url: string | URL | Request) => Response.json(body, { status }));
  globalThis.fetch = request as unknown as typeof fetch;
  return request;
}

test("lists active markets with pagination and preserves outcome order", async () => {
  const request = respond([market]);
  const results = await Polymarket.listMarkets({ limit: 5, offset: 10 });
  const url = new URL(String(request.mock.calls[0]?.[0]));
  expect(url.origin).toBe("https://gamma-api.polymarket.com");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    active: "true", closed: "false", limit: "5", offset: "10",
  });
  expect(results[0]?.outcomes).toEqual([{ label: "No", price: 0.7 }, { label: "Yes", price: 0.3 }]);
});

test("gets a trimmed market slug and accepts decoded arrays", async () => {
  const request = respond({ ...market, outcomes: ["No", "Yes"], outcomePrices: [0, 1] });
  const result = await Polymarket.getMarket({ marketSlug: " example-market " });
  expect(String(request.mock.calls[0]?.[0])).toEndWith("/markets/slug/example-market");
  expect(result.outcomes[0]?.price).toBe(0);
});

test("preserves unavailable prices and empty discovery results", async () => {
  respond({ ...market, outcomePrices: null });
  expect((await Polymarket.getMarket({ marketSlug: market.slug })).outcomes[0]?.price).toBeNull();
  respond([]);
  expect(await Polymarket.listMarkets({})).toEqual([]);
});

test("rejects invalid inputs before fetching", async () => {
  const request = respond([]);
  for (const input of [{ limit: 0 }, { limit: 101 }, { limit: 1.5 }, { offset: -1 }]) {
    await expect(Polymarket.listMarkets(input)).rejects.toThrow("limit must");
  }
  await expect(Polymarket.getMarket({ marketSlug: "../events" })).rejects.toThrow("valid Polymarket");
  expect(request).not.toHaveBeenCalled();
});

test.each([404, 429, 500])("surfaces Gamma HTTP %s", async (status) => {
  respond({ error: "unavailable" }, status);
  await expect(Polymarket.getMarket({ marketSlug: market.slug })).rejects.toThrow(String(status));
});

test.each(['["", "1"]', '["1.2", "0"]', '[null, "1"]', '["NaN", "0"]', '["0.5"]', "broken"])(
  "rejects malformed outcome prices %s", async (prices) => {
    respond({ ...market, outcomePrices: prices });
    await expect(Polymarket.getMarket({ marketSlug: market.slug })).rejects.toThrow("Polymarket returned");
  },
);

test("rejects malformed list and market payloads", async () => {
  respond({});
  await expect(Polymarket.listMarkets({})).rejects.toThrow("invalid market list");
  respond(null);
  await expect(Polymarket.getMarket({ marketSlug: market.slug })).rejects.toThrow("invalid market");
});
