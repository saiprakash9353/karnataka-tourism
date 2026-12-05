import net from "node:net";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

const PORT = Number(process.env.PG_LOCAL_PORT || 5432);
const HOST = "127.0.0.1";
const DATA_DIR = path.resolve(process.cwd(), ".pgdata");

function buildParamStatus(key, val) {
  const kBuf = Buffer.from(key + "\0", "utf8");
  const vBuf = Buffer.from(val + "\0", "utf8");
  const len = 4 + kBuf.length + vBuf.length;
  const out = Buffer.alloc(1 + len);
  out[0] = 83; // 'S'
  out.writeInt32BE(len, 1);
  kBuf.copy(out, 5);
  vBuf.copy(out, 5 + kBuf.length);
  return out;
}

function buildStartupResponse() {
  const authOk = Buffer.from([82, 0, 0, 0, 8, 0, 0, 0, 0]); // 'R', len 8, 0
  const keyData = Buffer.from([75, 0, 0, 0, 12, 0, 0, 0, 1, 0, 0, 0, 1]); // 'K'
  const ready = Buffer.from([90, 0, 0, 0, 5, 73]); // 'Z', 'I'
  return Buffer.concat([
    authOk,
    buildParamStatus("server_version", "16.3"),
    buildParamStatus("client_encoding", "UTF8"),
    buildParamStatus("standard_conforming_strings", "on"),
    buildParamStatus("DateStyle", "ISO, MDY"),
    keyData,
    ready,
  ]);
}

function stripTrailingReady(buf) {
  if (
    buf.length >= 6 &&
    buf[buf.length - 6] === 90 &&
    buf[buf.length - 5] === 0 &&
    buf[buf.length - 4] === 0 &&
    buf[buf.length - 3] === 0 &&
    buf[buf.length - 2] === 5
  ) {
    return buf.subarray(0, buf.length - 6);
  }
  return buf;
}

async function main() {
  const db = new PGlite(DATA_DIR);
  await db.waitReady;

  const startupResp = buildStartupResponse();

  const server = net.createServer((socket) => {
    let buffer = Buffer.alloc(0);
    let hasStarted = false;
    let queue = Promise.resolve();

    const processBuffer = async () => {
      while (true) {
        if (!hasStarted) {
          if (buffer.length < 8) break;
          const len = buffer.readInt32BE(0);
          if (buffer.length < len) break;
          const pkt = buffer.subarray(0, len);
          buffer = buffer.subarray(len);

          const hi = pkt.readInt16BE(4);
          const lo = pkt.readInt16BE(6);
          if (len === 8 && hi === 1234 && lo === 5679) {
            socket.write(Buffer.from("N"));
            continue;
          }
          hasStarted = true;
          socket.write(startupResp);
          continue;
        }

        if (buffer.length < 5) break;
        const msgType = buffer[0];
        const msgLen = buffer.readInt32BE(1);
        const total = 1 + msgLen;
        if (buffer.length < total) break;

        const pkt = Uint8Array.from(buffer.subarray(0, total));
        buffer = buffer.subarray(total);

        if (msgType === 88) {
          // 'X' Terminate
          socket.end();
          return;
        }

        const rawRes = await db.execProtocolRaw(pkt);
        if (rawRes && rawRes.length > 0) {
          let out = Buffer.from(rawRes);
          // Only Query ('Q'=81) and Sync ('S'=83) should emit ReadyForQuery
          if (msgType !== 81 && msgType !== 83) {
            out = stripTrailingReady(out);
          }
          if (out.length > 0) {
            socket.write(out);
          }
        }
      }
    };

    socket.on("data", (chunk) => {
      buffer = buffer.length === 0 ? chunk : Buffer.concat([buffer, chunk]);
      queue = queue.then(processBuffer).catch((err) => {
        console.error("PG socket error:", err);
      });
    });

    socket.on("error", () => {});
  });

  server.listen(PORT, HOST, () => {
    console.log(`Local PostgreSQL (PGlite) listening on ${HOST}:${PORT} -> ${DATA_DIR}`);
  });

  const shutdown = async () => {
    server.close();
    await db.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start local PostgreSQL:", err);
  process.exit(1);
});
