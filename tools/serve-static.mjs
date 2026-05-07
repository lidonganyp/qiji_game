import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, isAbsolute, join, normalize, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(process.argv[2] ?? "client/build/web-desktop-debug");
const port = Number(process.env.PORT ?? process.argv[3] ?? 4173);

const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "application/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
  [".ico", "image/x-icon"],
  [".bin", "application/octet-stream"],
  [".wasm", "application/wasm"],
]);

if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`[serve-static] missing directory: ${root}`);
  process.exit(1);
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const safePath = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "");
  const candidate = resolve(join(root, safePath || "index.html"));
  const filePath = candidate.endsWith(sep) ? join(candidate, "index.html") : candidate;
  const relativePath = relative(root, filePath);

  if (relativePath.startsWith("..") || isAbsolute(relativePath) || !existsSync(filePath) || !statSync(filePath).isFile()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("not found");
    return;
  }

  res.writeHead(200, {
    "content-type": contentTypes.get(extname(filePath).toLowerCase()) ?? "application/octet-stream",
    "cache-control": "no-store",
  });
  createReadStream(filePath).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`[serve-static] ${root} -> http://127.0.0.1:${port}`);
});

process.on("SIGTERM", () => server.close());
process.on("SIGINT", () => server.close());

export const serverFile = fileURLToPath(import.meta.url);
