import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const env = {
  ...process.env,
  MAILONYM_CONFIG: process.env.MAILONYM_CONFIG || "configs/development.yaml",
};
const commands = [];

if (!env.MAILONYM_DATABASE_URL && !env.MAILONYM_DATABASE_URL_FILE) {
  env.MAILONYM_DATABASE_URL =
    "postgres://mailonym:development@127.0.0.1:5432/mailonym?sslmode=disable";
  commands.push([
    "docker",
    ["compose", "up", "-d", "--wait", "--wait-timeout", "60", "postgres"],
  ]);
}

const goRun = ["run", "-buildvcs=false", "./cmd/mailonym"];
commands.push(["go", [...goRun, "migrate", "up"]], ["go", [...goRun, "serve"]]);

for (const [command, args] of commands) {
  try {
    const child = spawn(command, args, { cwd, env, stdio: "inherit" });
    const [code, signal] = await once(child, "close");
    if (code !== 0) {
      process.exitCode = code ?? (signal === "SIGINT" ? 130 : 1);
      break;
    }
  } catch (error) {
    const detail = error.code === "ENOENT" ? "executable missing from PATH" : error.message;
    console.error(`Could not start ${command} (${detail})`);
    process.exitCode = 1;
    break;
  }
}
