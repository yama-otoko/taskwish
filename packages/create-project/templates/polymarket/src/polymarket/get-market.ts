import { Step } from "taskwish";

import { actor } from "./polymarket";
import { fetchGamma, normalizeMarket } from "../shared/gamma";

export const { getMarket } = actor()
  .on("Command", "getMarket")

  .input({ marketSlug: "string" })

  .run(
    Step("validateMarketSlug", function () {
      const slug = this.input.marketSlug.trim();
      if (!/^[a-z0-9-]{1,300}$/.test(slug)) throw new Error("marketSlug must be a valid Polymarket market slug.");
      return slug;
    }),

    Step("fetchMarket", async function () {
      return fetchGamma(`/markets/slug/${encodeURIComponent(this.validateMarketSlug)}`);
    }),

    Step("marketSnapshot", function () {
      return normalizeMarket(this.fetchMarket);
    }),
  )

  .meta({
    description: "Fetch a Polymarket market and its outcome price snapshot by slug",
    input: {
      marketSlug: { description: "Copy a market slug from listMarkets (event slugs may differ)", example: "ai-industry-downturn-by-december-31-2026-857" },
    },
  });
