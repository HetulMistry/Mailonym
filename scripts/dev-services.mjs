import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Starts the containers that the Go server needs on this computer, then the server.
const { env } = process;
const services = ["mailpit"];

// The defaults in .env.example always set a URL, and the server accepts only one source.
if (env.MAILONYM_DATABASE_URL_FILE) delete env.MAILONYM_DATABASE_URL;

// Start PostgreSQL only for the Compose database, because .env may name another one.
const compose = /^(postgres:\/\/mailonym:development@(?:127\.0\.0\.1|localhost)):(\d+)(?=\/mailonym(?:\?|$))/;
const match = compose.exec(env.MAILONYM_DATABASE_URL ?? "");
if (match) {
  env.MAILONYM_DEV_DB_PORT ||= match[2];
  env.MAILONYM_DATABASE_URL = env.MAILONYM_DATABASE_URL.replace(compose, `$1:${env.MAILONYM_DEV_DB_PORT}`);
  services.unshift("postgres");
}

const docker = (...args) =>
  spawnSync("docker", ["compose", "-f", "compose.yaml", "-f", "compose.dev.yaml", ...args], {
    cwd: fileURLToPath(new URL("../", import.meta.url)),
    stdio: "inherit",
  }).status === 0;

// The containerized app uses the same port as the local server.
if (!docker("stop", "app") || !docker("up", "-d", "--wait", "--wait-timeout", "60", ...services)) {
  console.error("The local services did not start. Check that Docker is running and read the error above.");
  process.exit(1);
}

console.log("When the server is listening, open http://127.0.0.1:5173. Captured email: http://127.0.0.1:8025");
await import("./dev-server.mjs");
