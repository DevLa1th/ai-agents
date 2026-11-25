import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createLogger, defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Read the same .env as the API server, so a custom SERVER_PORT reaches the proxy too.
const envFile = new URL("./.env", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);
const SERVER = `http://127.0.0.1:${process.env.SERVER_PORT ?? 8787}`;

// The live connection runs through Vite's proxy, which prints a stack trace
// for every dropped connection. Two cases are routine, not errors:
// - a tab reloading or closing drops its socket (ECONNRESET and friends);
// - while the API server restarts (it reloads whenever its code is saved),
//   open tabs try to reconnect and are refused for a moment.
const logger = createLogger();
const logError = logger.error.bind(logger);
let lastRefused = 0;
logger.error = (msg, options) => {
  if (msg.includes("ws proxy")) {
    const code = (options?.error as { code?: string } | null | undefined)?.code ?? "";
    if (code === "ECONNRESET" || code === "ECONNABORTED" || code === "EPIPE") return;
    if (code === "ECONNREFUSED") {
      if (Date.now() - lastRefused > 10_000) logger.warn("The API server isn't answering (it may be restarting). Open tabs reconnect on their own.", { timestamp: true });
      lastRefused = Date.now();
      return;
    }
  }
  logError(msg, options);
};

// `--mode online` (npm run build:online) builds the server-free version into
// web/dist-online: relative paths, so it works from any folder or host.
export default defineConfig(({ mode }) => ({
  root: "web",
  base: mode === "online" ? "./" : "/",
  publicDir: mode === "online" ? "public-online" : "public",
  customLogger: logger,
  plugins: [react()],
  resolve: { alias: { "@shared": fileURLToPath(new URL("./shared", import.meta.url)) } },
  server: {
    port: 5173,
    proxy: {
      "/api": SERVER,
      "/ws": { target: SERVER, ws: true },
    },
  },
  // The 3D office (three.js) is its own lazily loaded chunk, so a ~720 kB chunk is expected.
  build: { outDir: mode === "online" ? "dist-online" : "dist", emptyOutDir: true, chunkSizeWarningLimit: 800 },
}));
