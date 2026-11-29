#!/usr/bin/env node
// Checks the dependency versions used by the templates (templates/**/layer.json)
// against the npm registry.
//
//   node scripts/update-template-deps.js           # report only
//   node scripts/update-template-deps.js --write   # update within the allowed range
//   node scripts/update-template-deps.js --write --major   # also take new majors
//
// "^x.y.z" may move to the newest x.*.*, "~x.y.z" to the newest x.y.*.
// Always run `npm run test:e2e` after updating.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TEMPLATES_DIR = fileURLToPath(new URL("../templates", import.meta.url));
const DEPENDENCY_FIELDS = ["dependencies", "devDependencies"];

const parse = (version) => version.split(".").map(Number);

const compare = (a, b) => {
  const [x, y] = [parse(a), parse(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

/**
 * Picks the version a range should move to.
 * @param {string[]} versions every published version
 * @param {string} range current range, e.g. "^5.3.0" or "~6.0.3"
 * @param {{ major?: boolean }} options
 * @returns {{ prefix: string, current: string, wanted: string, latest: string }}
 */
export const pickVersion = (versions, range, { major = false } = {}) => {
  const [, prefix = "", current] = /^([~^]?)(\d+\.\d+\.\d+)$/.exec(range) ?? [];
  if (!current) throw new Error(`Unsupported range "${range}"`);

  const stable = versions.filter((v) => /^\d+\.\d+\.\d+$/.test(v)).sort(compare);
  const latest = stable.at(-1) ?? current;
  const [curMajor, curMinor] = parse(current);

  const allowed = stable.filter((v) => {
    const [maj, min] = parse(v);
    if (major) return true;
    if (prefix === "^") return maj === curMajor;
    if (prefix === "~") return maj === curMajor && min === curMinor;
    return v === current;
  });
  const candidate = allowed.at(-1) ?? current;
  const wanted = compare(candidate, current) > 0 ? candidate : current;

  return { prefix, current, wanted, latest };
};

const findLayerFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return findLayerFiles(full);
    return entry.name === "layer.json" ? [full] : [];
  });

const publishedVersions = (name) =>
  JSON.parse(
    execFileSync("npm", ["view", name, "versions", "--json"], {
      encoding: "utf8",
      shell: process.platform === "win32",
    }),
  );

const main = () => {
  const write = process.argv.includes("--write");
  const major = process.argv.includes("--major");
  const files = findLayerFiles(TEMPLATES_DIR);

  const layers = files.map((file) => ({ file, json: JSON.parse(fs.readFileSync(file, "utf8")) }));
  const ranges = new Map();
  for (const { json } of layers) {
    for (const field of DEPENDENCY_FIELDS) {
      for (const [name, range] of Object.entries(json.package?.[field] ?? {})) {
        ranges.set(`${name}@${range}`, { name, range });
      }
    }
  }

  const cache = new Map();
  const updates = new Map();
  const rows = [];
  for (const { name, range } of [...ranges.values()].sort((a, b) => a.name.localeCompare(b.name))) {
    if (!cache.has(name)) cache.set(name, publishedVersions(name));
    const { prefix, current, wanted, latest } = pickVersion(cache.get(name), range, { major });
    if (wanted !== current) updates.set(`${name}@${range}`, `${prefix}${wanted}`);
    rows.push([name, range, wanted === current ? "-" : `${prefix}${wanted}`, latest]);
  }

  const widths = [0, 1, 2, 3].map((i) =>
    Math.max(...[["package", "current", "update", "latest"], ...rows].map((r) => r[i].length)),
  );
  const print = (row) => console.log(row.map((cell, i) => cell.padEnd(widths[i])).join("  "));
  print(["package", "current", "update", "latest"]);
  rows.forEach(print);

  if (!write) {
    console.log(
      updates.size
        ? `\n${updates.size} update(s) available. Run with --write to apply.`
        : "\nEverything is up to date.",
    );
    return;
  }

  for (const { file, json } of layers) {
    let changed = false;
    for (const field of DEPENDENCY_FIELDS) {
      const deps = json.package?.[field] ?? {};
      for (const [name, range] of Object.entries(deps)) {
        const next = updates.get(`${name}@${range}`);
        if (next) {
          deps[name] = next;
          changed = true;
        }
      }
    }
    if (changed) fs.writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
  }
  console.log(`\nUpdated ${updates.size} range(s). Now run: npm run format && npm run test:e2e`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
