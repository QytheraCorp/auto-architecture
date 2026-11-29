import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const created = [];
process.on("exit", () =>
  created.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })),
);

export const tmpDir = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "auto-architecture-test-"));
  created.push(dir);
  return dir;
};

export const listFiles = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory()
      ? listFiles(full, base)
      : [path.relative(base, full).split(path.sep).join("/")];
  });

export const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
