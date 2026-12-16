import { createServer } from "node:http";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { initSocket } from "./sockets/index.js";
async function bootstrap() {
  await connectDatabase();
  const httpServer = createServer(app);
  initSocket(httpServer);
  httpServer.listen(env.PORT, () =>
    console.log(`Server running on port ${env.PORT}`),
  );
}
bootstrap().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
