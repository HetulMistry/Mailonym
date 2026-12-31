import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Runs the services and the website together, and stops both when either ends.
// `bun run --parallel` ignores Ctrl+C on Windows and leaves the servers running.
const cwd = fileURLToPath(new URL("../", import.meta.url));
const windows = process.platform === "win32";

const children = ["dev:services", "dev"].map((script) =>
  // A process group of its own lets POSIX systems stop the whole tree.
  spawn("bun", ["run", script], { cwd, stdio: ["ignore", "inherit", "inherit"], detached: !windows }),
);

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const { pid } of children) {
    if (!pid) continue;
    if (windows) spawnSync("taskkill", ["/T", "/F", "/PID", String(pid)], { stdio: "ignore" });
    else {
      try {
        process.kill(-pid, "SIGTERM");
      } catch (error) {
        if (error.code !== "ESRCH") throw error;
      }
    }
  }
  process.exit(code);
}

for (const child of children) {
  child.on("error", (error) => {
    console.error(`Could not start bun (${error.message})`);
    stop(1);
  });
  child.on("exit", (code) => stop(code ?? 1));
}
process.on("SIGINT", () => stop(130));
process.on("SIGTERM", () => stop(143));
