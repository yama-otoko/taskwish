import { Step } from "taskwish";

import { actor } from "./polymarket";
import { fetchGamma, normalizeMarket } from "../shared/gamma";

export const { listMarkets } = actor()
  .on("Command", "listMarkets")

  .input({ "limit?": "number", "offset?": "number" })

  .run(
    Step("validatePagination", function () {
      const limit = this.input.limit ?? 10;
      const offset = this.input.offset ?? 0;
      if (!Number.isInteger(limit) || limit < 1 || limit > 100 ||
          !Number.isSafeInteger(offset) || offset < 0) {
        throw new Error("limit must be an integer from 1 to 100; offset must be a nonnegative safe integer.");
      }
      return new URLSearchParams({ active: "true", closed: "false", limit: String(limit), offset: String(offset) }).toString();
    }),

    Step("fetchMarkets", async function () {
      return fetchGamma(`/markets?${this.validatePagination}`);
    }),

    Step("marketSnapshots", function () {
      if (!Array.isArray(this.fetchMarkets)) throw new Error("Polymarket returned an invalid market list.");
      return this.fetchMarkets.map(normalizeMarket);
    }),
  )

  .meta({
    description: "Browse active, open Polymarket markets and their outcome price snapshots",
    input: {
      limit: { description: "Page size (1–100, defaults to 10)", example: 10 },
      offset: { description: "Number of markets to skip (defaults to 0)", example: 0 },
    },
  });
