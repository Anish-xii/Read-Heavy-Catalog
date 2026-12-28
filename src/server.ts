import { app } from "./app.js";
import { env } from "./config/env.js";
import { closeRedis } from "./config/redis.js";

const server = app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`[server] received ${signal}, closing...`);
  server.close(async () => {
    try {
      await closeRedis();
    } finally {
      process.exit(0);
    }
  });
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));