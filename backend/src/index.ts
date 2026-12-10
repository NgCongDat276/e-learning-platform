import "dotenv/config";
import http from "http";
import app from "./app";
import { envConfig } from "./config/env.config";
import { initSocketServer } from "./common/socket/socket";
import { startPayoutScheduler } from "./modules/revenue/payout.scheduler";

const PORT = envConfig.PORT;
const httpServer = http.createServer(app);

initSocketServer(httpServer);

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server is running on http://0.0.0.0:${PORT}`);
  console.log(`🔌 WebSocket (Socket.IO) server initialized`);
  console.log(`📚 Swagger Docs available at http://localhost:${PORT}/api-docs`);
  startPayoutScheduler();
});
// Cloudflare R2 bucket: elearning-platform-storage
