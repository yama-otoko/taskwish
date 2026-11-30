import { Console } from "@taskwish/console";
import { Server } from "@taskwish/server";

import { Polymarket } from "./src/polymarket";

await Server("TaskWish Polymarket", {
  apps: [Console()],
  workspace: [Polymarket],
});
