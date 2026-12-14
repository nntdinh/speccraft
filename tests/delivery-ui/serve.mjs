import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const local = process.argv.includes("--local");
const page = new URL(local ? "./dist/index.html" : "./index.html", import.meta.url);
createServer((request, response) => {
  const path = request.url.split("?")[0];
  if (!["/", "/index.html"].includes(path) || !["GET", "HEAD"].includes(request.method)) {
    return response.writeHead(404).end();
  }
  const html = readFileSync(page);
  response.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
    "Cache-Control": "no-store",
  });
  response.end(html);
}).listen(3000, local ? "127.0.0.1" : "0.0.0.0");
