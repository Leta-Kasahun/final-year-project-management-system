import { app } from "./app.js";
import { appConfig } from "./config/index.js";

const server = app.listen(appConfig.port, () => {
  console.log(`API server running on port ${appConfig.port} (${appConfig.env})`);
});

const shutdown = (signal: string) => {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
