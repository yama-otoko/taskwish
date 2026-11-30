import { actor } from "./polymarket";
import { getMarket } from "./get-market";
import { listMarkets } from "./list-markets";

export const { Polymarket } = actor().service({ listMarkets, getMarket });
