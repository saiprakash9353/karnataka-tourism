import net from "node:net";
import { spawn } from "node:child_process";

const PG_HOST = "127.0.0.1";
const PG_PORT = Number(process.env.PG_LOCAL_PORT || 5432);

function isPortOpen(host, port) {
  return new Promise((resolve) => {
    const sock = net.createConnection({ host, port });
    sock.setTimeout(800);
    sock.on("connect", () => {
      sock.destroy();
      resolve(true);
    });
    sock.on("error", () => resolve(false));
    sock.on("timeout", () => {
      sock.destroy();
      resolve(false);
    });
  });
}

async function main() {
  let dbProc = null;
  const alreadyUp = await isPortOpen(PG_HOST, PG_PORT);

  if (!alreadyUp) {
    console.log("Starting local PostgreSQL (PGlite) on 127.0.0.1:5432...");
    dbProc = spawn(process.execPath, ["scripts/pg-local.mjs"], {
      stdio: "inherit",
    });

    for (let i = 0; i < 40; i++) {
      if (await isPortOpen(PG_HOST, PG_PORT)) break;
      await new Promise((r) => setTimeout(r, 250));
    }
  } else {
    console.log("PostgreSQL already listening on 127.0.0.1:5432.");
  }

  const nextBin = process.platform === "win32" ? "npx.cmd" : "npx";
  const nextProc = spawn(nextBin, ["next", "dev"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  const cleanup = () => {
    if (nextProc && !nextProc.killed) nextProc.kill();
    if (dbProc && !dbProc.killed) dbProc.kill();
  };

  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);

  nextProc.on("exit", (code) => {
    if (dbProc && !dbProc.killed) dbProc.kill();
    process.exit(code ?? 0);
  });
}

main();
