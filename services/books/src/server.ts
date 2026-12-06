import { app } from "./app.js";
import "./auth/login.js";
import "./auth/refresh.js";

import { config } from "./config.js";
import { pool } from "./db.js";

const server = app.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port}`);
});

function shutdown(signal: string): void {
  console.log(`${signal} received; shutting down`);

  server.close((error) => {
    if (error) {
      console.error("Failed to close HTTP server:", error);
      process.exitCode = 1;
    }

    void pool.end().catch((poolError: unknown) => {
      console.error("Failed to close database pool:", poolError);
      process.exitCode = 1;
    });
  });
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));
