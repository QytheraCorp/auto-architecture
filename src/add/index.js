// Adds extras (or AI assistants) to an existing project without overwriting
// the user's work: the project is rendered twice in a temporary folder, with
// and without the new extras, and each file is compared with the one on disk.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createProject } from "../create/index.js";
import { EXTRAS, AI_ASSISTANTS } from "../options.js";
import { MANIFEST_FILE, loadProject, writeManifest } from "../project.js";

const listFiles = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full)];
  });

const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null);
const union = (a, b) => [...new Set([...a, ...b])];
const ordered = (values, catalog) =>
  catalog.map((item) => item.value).filter((value) => values.includes(value));

const render = (dir, packageName, manifest) => {
  createProject({ ...manifest, dir, packageName });
  return dir;
};

/** Adds missing dependencies and scripts, never touching existing ones. */
const mergePackageJson = (current, rendered) => {
  const added = [];
  const next = { ...current };
  for (const field of ["scripts", "dependencies", "devDependencies"]) {
    for (const [name, value] of Object.entries(rendered[field] ?? {})) {
      if (next[field]?.[name] !== undefined) continue;
      next[field] = { ...next[field], [name]: value };
      added.push(`${field === "scripts" ? "script" : field.replace(/ies$/, "y")} ${name}`);
    }
  }
  return { next, added };
};

/**
 * @param {{ cwd: string, extras?: string[], ai?: string[] }} options
 * @returns {{ root: string, created: string[], updated: string[], skipped: string[],
 *            packageChanges: string[], extras: string[], ai: string[] }}
 */
export const addToProject = ({ cwd, extras = [], ai = [] }) => {
  const { root, manifest } = loadProject(cwd);

  const unknown = [
    ...extras.filter((extra) => !EXTRAS.some((item) => item.value === extra)),
    ...ai.filter((assistant) => !AI_ASSISTANTS.some((item) => item.value === assistant)),
  ];
  if (unknown.length) throw new Error(`Unknown extra or assistant: ${unknown.join(", ")}.`);

  const requested = ai.length && !extras.includes("ai") ? [...extras, "ai"] : extras;
  const next = {
    ...manifest,
    extras: ordered(union(manifest.extras, requested), EXTRAS),
    ai: ordered(union(manifest.ai, ai), AI_ASSISTANTS),
  };
  const newExtras = next.extras.filter((extra) => !manifest.extras.includes(extra));
  const newAi = next.ai.filter((assistant) => !manifest.ai.includes(assistant));
  if (!newExtras.length && !newAi.length) {
    throw new Error("Nothing to add: the project already has everything you asked for.");
  }

  const packagePath = path.join(root, "package.json");
  const currentPackage = JSON.parse(fs.readFileSync(packagePath, "utf8"));
  const packageName = currentPackage.name ?? path.basename(root);

  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "auto-architecture-add-"));
  try {
    const before = render(path.join(temp, "before"), packageName, manifest);
    const after = render(path.join(temp, "after"), packageName, next);

    const created = [];
    const updated = [];
    const skipped = [];
    for (const relative of listFiles(after)) {
      if (relative === "package.json" || relative === MANIFEST_FILE) continue;
      const target = path.join(root, relative);
      const wanted = read(path.join(after, relative));
      const current = read(target);
      const display = relative.split(path.sep).join("/");

      if (current === wanted) continue;
      if (current === null) {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, wanted);
        created.push(display);
      } else if (current === read(path.join(before, relative))) {
        // Untouched since generation: safe to update for the new extras.
        fs.writeFileSync(target, wanted);
        updated.push(display);
      } else {
        skipped.push(display);
      }
    }

    const rendered = JSON.parse(fs.readFileSync(path.join(after, "package.json"), "utf8"));
    const { next: nextPackage, added: packageChanges } = mergePackageJson(currentPackage, rendered);
    if (packageChanges.length) {
      fs.writeFileSync(packagePath, JSON.stringify(nextPackage, null, 2) + "\n");
    }

    const { extras: finalExtras, ai: finalAi, ...rest } = next;
    writeManifest(root, {
      ...rest,
      extras: finalExtras,
      ...(finalExtras.includes("ai") && finalAi.length && { ai: finalAi }),
    });

    return { root, created, updated, skipped, packageChanges, extras: newExtras, ai: newAi };
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
};
