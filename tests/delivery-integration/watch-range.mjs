// Imported only by get subprocesses. Record positions, never the file contents.
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { basename } from "node:path";

const { openSync, closeSync, readFileSync, readSync, appendFileSync } = fs;
const isSource = value => typeof value === "string" && basename(value) === "all-components.html";
let source;
fs.closeSync = function (fd) {
  if (fd === source) source = undefined;
  return closeSync(fd);
};
fs.openSync = function (path, ...args) {
  const fd = openSync(path, ...args);
  if (isSource(path)) source = fd;
  return fd;
};
fs.readFileSync = function (path, ...args) {
  if (isSource(path) || path === source) throw new Error("Unexpected read of entire catalog");
  return readFileSync(path, ...args);
};
fs.readSync = function (...args) {
  const bytes = readSync(...args);
  if (args[0] === source) appendFileSync("ranges.log", JSON.stringify([args[4], bytes]) + "\n");
  return bytes;
};
syncBuiltinESMExports();
