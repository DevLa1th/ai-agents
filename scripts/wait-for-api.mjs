// Start the web UI only once the API server is listening, so a browser tab
// that's already open doesn't reach the proxy before anything is behind it.
import { existsSync } from "node:fs";
import net from "node:net";

const envFile = new URL("../.env", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);
const port = Number(process.env.SERVER_PORT) || 8787;

const answers = () =>
  new Promise((resolve) => {
    const socket = net.connect(port, "127.0.0.1");
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });

const deadline = Date.now() + 30_000;
while (Date.now() < deadline) {
  if (await answers()) process.exit(0);
  await new Promise((r) => setTimeout(r, 250));
}
console.warn(`[agentoffice] The API server isn't answering on port ${port} after 30 seconds. Starting the web UI anyway.`);
