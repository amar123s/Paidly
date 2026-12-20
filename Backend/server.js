import mongoose from "mongoose";
import { env } from "./config/env.js";
import connection from "./config/Redis.js";
import { ConnectDB } from "./config/Database.js";
import app from "./app.js";

try {
  await ConnectDB();
} catch (err) {
  console.error("Startup failed:", err);
  process.exit(1);
}

if (env.RUN_WORKERS) {
  process.env.INLINE_WORKERS = "true";
  await import("./workers/worker.js");
  await import("./workers/reminder.worker.js");
}

const server = app.listen(env.PORT, () => console.log(`Server is live on ${env.PORT}`));

function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await mongoose.connection.close();
    await connection.quit();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));