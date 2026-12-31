import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const env = {
  ...process.env,
  MAILONYM_CONFIG: process.env.MAILONYM_CONFIG || "configs/development.yaml",
};

if (process.platform === "win32" && process.env.ProgramFiles) {
  const goBin = join(process.env.ProgramFiles, "Go", "bin");
  if (existsSync(join(goBin, "go.exe"))) {
    const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path") ?? "Path";
    env[pathKey] = env[pathKey] ? `${env[pathKey]}${delimiter}${goBin}` : goBin;
  }
}

const commands = [];
const needsGoBootstrap = !existsSync(join(cwd, "go.sum"));
if (needsGoBootstrap) {
  commands.push(["go", ["mod", "tidy"]]);
}

if (!env.MAILONYM_DATABASE_URL && !env.MAILONYM_DATABASE_URL_FILE) {
  const databasePort = env.MAILONYM_DEV_DB_PORT || "15432";
  if (!/^[1-9][0-9]{0,4}$/.test(databasePort) || Number(databasePort) > 65535) {
    console.error("MAILONYM_DEV_DB_PORT must be a port number between 1 and 65535.");
    process.exit(1);
  }

  env.MAILONYM_DEV_DB_PORT = databasePort;
  env.MAILONYM_DATABASE_URL =
    `postgres://mailonym:development@127.0.0.1:${databasePort}/mailonym?sslmode=disable`;
  commands.push([
    "docker",
    ["compose", "up", "-d", "--wait", "--wait-timeout", "60", "postgres"],
  ]);
}

const goRun = ["run", "-buildvcs=false", "./cmd/mailonym"];
commands.push(["go", [...goRun, "migrate", "up"]], ["go", [...goRun, "serve"]]);

for (const [command, args] of commands) {
  const isGoBootstrap = command === "go" && args[0] === "mod";
  if (isGoBootstrap) console.log("Generating go.sum with go mod tidy...");

  try {
    const child = spawn(command, args, { cwd, env, stdio: "inherit" });
    const [code, signal] = await once(child, "close");
    if (code !== 0) {
      if (isGoBootstrap && !signal) {
        console.error("Go dependency setup failed. Resolve the error above and rerun bun run dev:server.");
      }
      process.exitCode = code ?? (signal === "SIGINT" ? 130 : 1);
      break;
    }
  } catch (error) {
    const detail = error.code === "ENOENT" ? "executable missing from PATH" : error.message;
    console.error(`Could not start ${command} (${detail})`);
    if (command === "go" && error.code === "ENOENT") {
      console.error("Install Go 1.27 or newer and open a new terminal, or add Go's bin directory to PATH.");
    }
    process.exitCode = 1;
    break;
  }
}
