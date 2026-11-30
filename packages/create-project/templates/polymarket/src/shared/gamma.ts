export async function fetchGamma(path: string): Promise<unknown> {
  const response = await fetch(`https://gamma-api.polymarket.com${path}`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`Polymarket Gamma API returned ${response.status} ${response.statusText}.`);
  }
  return response.json();
}

function array(value: unknown, field: string): unknown[] {
  if (typeof value === "string") {
    try { value = JSON.parse(value); }
    catch { throw new Error(`Polymarket returned invalid ${field}.`); }
  }
  if (!Array.isArray(value)) throw new Error(`Polymarket returned invalid ${field}.`);
  return value;
}

export function normalizeMarket(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Polymarket returned an invalid market.");
  }
  const market = value as Record<string, unknown>;
  if (typeof market.id !== "string" || !market.id ||
      typeof market.slug !== "string" || !market.slug ||
      typeof market.question !== "string") {
    throw new Error("Polymarket returned incomplete market identity.");
  }
  const outcomes = array(market.outcomes, "outcomes");
  // Some markets have no price snapshot yet. Preserve that as null, never zero.
  const prices = market.outcomePrices == null ? null : array(market.outcomePrices, "outcomePrices");
  if (!outcomes.length || (prices && prices.length !== outcomes.length)) {
    throw new Error("Polymarket returned mismatched outcomes and prices.");
  }
  return {
    id: market.id,
    slug: market.slug,
    question: market.question,
    active: market.active === true,
    closed: market.closed === true,
    endDate: typeof market.endDate === "string" ? market.endDate : null,
    outcomes: outcomes.map((label, index) => {
      if (typeof label !== "string" || !label.trim()) {
        throw new Error("Polymarket returned an invalid outcome label.");
      }
      if (!prices) return { label, price: null };
      const raw = prices[index];
      if ((typeof raw !== "number" && typeof raw !== "string") ||
          (typeof raw === "string" && !raw.trim())) {
        throw new Error("Polymarket returned an invalid outcome price.");
      }
      const price = Number(raw);
      if (!Number.isFinite(price) || price < 0 || price > 1) {
        throw new Error("Polymarket returned an invalid outcome price.");
      }
      return { label, price };
    }),
    fetchedAt: new Date().toISOString(),
  };
}
