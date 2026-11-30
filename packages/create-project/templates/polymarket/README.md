# Polymarket

A TaskWish actor that reads prediction markets through Polymarket's public
[Gamma API](https://docs.polymarket.com/api-reference/markets/list-markets).
No wallet, API key, or model provider is required.

## Run

```sh
bun install
bun start
```

Open the Console URL printed at startup, using the local TaskWish API key
printed by the server. Run **Polymarket → listMarkets** with `{}`, then copy
a returned `slug` into **getMarket** as `{ "marketSlug": "..." }`.
A market slug can differ from its parent event's URL slug.

For Node.js 20+, use `npm install` and `npm run start:node`.

## Actions

- `listMarkets({ limit?: number, offset?: number })` fetches active, open
  markets. Defaults: 10 results, offset 0; maximum page size: 100. Increase
  offset by limit for the next page; an empty page ends discovery.
- `getMarket({ marketSlug: string })` fetches one market, including closed
  markets when explicitly requested.

Both return market identity, active/closed flags, end date, labeled outcome
prices from 0 to 1, and the local retrieval timestamp. Missing price snapshots
are represented by null. These are Gamma snapshots, not executable order-book
quotes; `fetchedAt` records retrieval time, not the upstream price update time.
The example only reads market data and does not place trades.

Requests time out after 15 seconds. HTTP errors (including 404 and 429) are
reported to the caller. Responses are validated before they reach Console.

## Verify

```sh
bun run check
bun test
```

Tests mock HTTP responses and require no network access.
