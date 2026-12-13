import { createServer } from "node:http";

import { app } from "./app.js";
import { validateEnv } from "./config/env.js";
import { initializeRealtime } from "./realtime/realtime.js";

const env = validateEnv(process.env);

const httpServer = createServer(app);
initializeRealtime(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});
