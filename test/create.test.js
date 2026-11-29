import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { MANIFEST_FILE, createProject, resolveLayers } from "../src/create/index.js";
import {
  AI_ASSISTANTS,
  ARCHITECTURES,
  EXTRAS,
  FRAMEWORKS,
  LANGUAGES,
  isFrameworkSupported,
} from "../src/options.js";
import { listFiles, readJson, tmpDir } from "./helpers.js";

const combos = ARCHITECTURES.flatMap(({ value: arch }) =>
  LANGUAGES.flatMap(({ value: lang }) =>
    FRAMEWORKS.filter(({ value }) => isFrameworkSupported(value, lang)).map(
      ({ value: framework }) => ({
        arch,
        lang,
        framework,
      }),
    ),
  ),
);

const EXPECTED_FILES = {
  mvc: [
    "src/models/home-model",
    "src/views/index.ejs",
    "src/public/styles/style.css",
    "tests/http/home.test",
  ],
  clean: [
    "src/domain/entities/user",
    "src/domain/repositories/user-repository",
    "src/application/use-cases/create-user",
    "src/infrastructure/repositories/in-memory-user-repository",
    "src/interfaces/http/controllers/user-controller",
    "src/main/container",
    "tests/http/users.test",
  ],
};

const PLACEHOLDER = /__[A-Z_]+__/;
const DIRECTIVE = /^\s*@@(if|else|endif)\b/m;
const ALL_EXTRAS = EXTRAS.map((e) => e.value);
const ALL_AI = AI_ASSISTANTS.map((a) => a.value);

// Paths quoted in Markdown (`src/...`) must exist, or at least their folder
// must exist when they are examples of new files (`src/models/product-model.ts`).
const MARKDOWN_PATH = /`((?:src|tests|docs|\.claude|\.github)\/[\w./-]*)`/g;
const brokenMarkdownPaths = (dir, file) => {
  const content = fs.readFileSync(path.join(dir, file), "utf8");
  return [...content.matchAll(MARKDOWN_PATH)]
    .map(([, quoted]) => quoted.replace(/\/$/, ""))
    .filter((quoted) => {
      if (fs.existsSync(path.join(dir, quoted))) return false;
      const isNewFile = path.extname(quoted) !== "";
      return !(isNewFile && fs.existsSync(path.join(dir, path.dirname(quoted))));
    });
};

describe("createProject", () => {
  it("supports 10 combinations", () => {
    assert.equal(combos.length, 10);
  });

  for (const combo of combos) {
    const label = `${combo.arch} + ${combo.lang} + ${combo.framework}`;

    it(`generates ${label}`, () => {
      const dir = path.join(tmpDir(), "app");
      const files = createProject({ ...combo, dir, packageName: "app" });
      const onDisk = listFiles(dir);
      const ext = combo.lang;

      assert.deepEqual([...files].sort(), [...onDisk].sort());

      for (const expected of EXPECTED_FILES[combo.arch]) {
        const file =
          expected.endsWith(".ejs") || expected.endsWith(".css") ? expected : `${expected}.${ext}`;
        assert.ok(onDisk.includes(file), `missing ${file}`);
      }
      assert.ok(onDisk.includes(`src/server.${ext}`));
      assert.ok(onDisk.includes(".gitignore"));
      assert.ok(!onDisk.some((file) => file.includes("_dot_")), "dotfile not renamed");
      assert.ok(!onDisk.some((file) => file.endsWith("layer.json")), "layer manifest copied");
      assert.equal(onDisk.includes("tsconfig.json"), combo.lang === "ts");

      // Files of the other language must not leak in.
      const otherExt = combo.lang === "ts" ? ".js" : ".ts";
      assert.ok(
        !onDisk.some((f) => f.startsWith("src/") && f.endsWith(otherExt)),
        "wrong language file",
      );

      for (const file of onDisk) {
        const content = fs.readFileSync(path.join(dir, file), "utf8");
        assert.doesNotMatch(content, PLACEHOLDER, `placeholder left in ${file}`);
      }

      const pkg = readJson(path.join(dir, "package.json"));
      assert.equal(pkg.name, "app");
      assert.equal(pkg.type, "module");
      assert.ok(pkg.scripts.dev && pkg.scripts.start && pkg.scripts.test);
      assert.ok(pkg.devDependencies.vitest);
      const frameworkDependency = { express: "express", fastify: "fastify", nest: "@nestjs/core" }[
        combo.framework
      ];
      assert.ok(pkg.dependencies[frameworkDependency], `missing ${frameworkDependency}`);
      if (combo.lang === "ts") assert.ok(pkg.devDependencies.typescript && pkg.scripts.build);
      // The project pins the CLI that generated it.
      assert.ok(pkg.devDependencies["auto-architecture"]);
      assert.equal(pkg.scripts["check:architecture"], "auto-architecture check");
      assert.equal(pkg.scripts.generate, "auto-architecture generate");

      assert.deepEqual(readJson(path.join(dir, MANIFEST_FILE)), {
        generator: readJson(new URL("../package.json", import.meta.url)).version,
        ...combo,
        pm: "npm",
        extras: [],
      });
    });
  }

  for (const combo of combos) {
    for (const pm of ["npm", "pnpm"]) {
      it(`renders every extra for ${combo.arch} + ${combo.lang} + ${combo.framework} (${pm})`, () => {
        const dir = path.join(tmpDir(), "app");
        createProject({ ...combo, pm, extras: ALL_EXTRAS, ai: ALL_AI, dir, packageName: "app" });
        const files = listFiles(dir);

        for (const expected of [
          "AGENTS.md",
          "CLAUDE.md",
          "GEMINI.md",
          ".claude/settings.json",
          ".claude/agents/architecture-reviewer.md",
          ".claude/skills/run-checks/SKILL.md",
          ".github/copilot-instructions.md",
          ".github/instructions/tests.instructions.md",
          ".github/workflows/ci.yml",
          ".github/workflows/docker.yml",
          ".github/dependabot.yml",
          ".github/pull_request_template.md",
          "docs/ARCHITECTURE.md",
          "docs/adr/0001-architecture-and-stack.md",
          "CONTRIBUTING.md",
        ]) {
          assert.ok(files.includes(expected), `missing ${expected}`);
        }
        const skills =
          combo.arch === "mvc"
            ? ["add-page", "add-model"]
            : ["add-feature", "add-use-case", "add-endpoint"];
        for (const skill of skills)
          assert.ok(files.includes(`.claude/skills/${skill}/SKILL.md`), skill);

        for (const file of files) {
          const content = fs.readFileSync(path.join(dir, file), "utf8");
          assert.doesNotMatch(content, PLACEHOLDER, `placeholder left in ${file}`);
          assert.doesNotMatch(content, DIRECTIVE, `directive left in ${file}`);
          if (file.endsWith(".json")) assert.doesNotThrow(() => JSON.parse(content), file);
          if (file.endsWith(".md")) assert.deepEqual(brokenMarkdownPaths(dir, file), [], file);
        }

        const skillFiles = files.filter(
          (f) => f.endsWith("SKILL.md") || f.startsWith(".claude/agents/"),
        );
        for (const file of skillFiles) {
          assert.match(
            fs.readFileSync(path.join(dir, file), "utf8"),
            /^---\nname: [a-z-]+\ndescription: .+\n/,
            file,
          );
        }

        const layerRules =
          combo.arch === "clean"
            ? ["domain", "application", "interfaces", "infrastructure", "main"]
            : ["models", "controllers", "views"];
        for (const layer of layerRules) {
          const file = `.github/instructions/${layer}.instructions.md`;
          assert.match(
            fs.readFileSync(path.join(dir, file), "utf8"),
            /^---\napplyTo: "src\//,
            file,
          );
        }
        const agents = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8");
        for (const section of [
          "## Golden rules",
          "## Stack",
          "## Testing",
          "## Definition of done",
          "## Never",
        ]) {
          assert.ok(agents.includes(section), section);
        }
        assert.match(agents, /check:architecture/);
        assert.match(
          agents,
          new RegExp(
            `\`${{ express: "express", fastify: "fastify", nest: "@nestjs/core" }[combo.framework]}\` \\^`,
          ),
        );

        const ci = fs.readFileSync(path.join(dir, ".github/workflows/ci.yml"), "utf8");
        assert.match(ci, pm === "pnpm" ? /pnpm\/action-setup/ : /run: npm ci/);
        assert.equal(ci.includes("typecheck"), combo.lang === "ts");
        assert.match(ci, /lint/);
      });
    }
  }

  it("only adds the files of the chosen AI assistants", () => {
    const dir = path.join(tmpDir(), "app");
    createProject({
      arch: "clean",
      lang: "ts",
      framework: "express",
      extras: ["ai", "docs"],
      ai: ["copilot"],
      dir,
      packageName: "app",
    });
    const files = listFiles(dir);
    assert.ok(files.includes("AGENTS.md"));
    assert.ok(files.includes(".github/copilot-instructions.md"));
    assert.ok(
      !files.some((f) => f === "CLAUDE.md" || f === "GEMINI.md" || f.startsWith(".claude/")),
    );

    for (const file of ["AGENTS.md", "README.md", "CONTRIBUTING.md"]) {
      const content = fs.readFileSync(path.join(dir, file), "utf8");
      assert.doesNotMatch(content, /CLAUDE\.md|GEMINI\.md|\.claude|run-checks/, file);
    }
    assert.match(fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8"), /copilot-instructions/);
    assert.deepEqual(readJson(path.join(dir, MANIFEST_FILE)).ai, ["copilot"]);
  });

  it("generates only AGENTS.md when no assistant is chosen", () => {
    const dir = path.join(tmpDir(), "app");
    createProject({
      arch: "mvc",
      lang: "js",
      framework: "express",
      extras: ["ai"],
      ai: [],
      dir,
      packageName: "app",
    });
    const files = listFiles(dir);
    assert.ok(files.includes("AGENTS.md"));
    assert.ok(!files.some((f) => /CLAUDE|GEMINI|copilot|\.claude/.test(f)));
    assert.doesNotMatch(
      fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8"),
      /single source of truth/,
    );
  });

  it("leaves extras out unless selected", () => {
    const dir = path.join(tmpDir(), "app");
    createProject({
      arch: "clean",
      lang: "js",
      framework: "express",
      extras: ["github"],
      dir,
      packageName: "app",
    });
    const files = listFiles(dir);
    assert.ok(files.includes(".github/workflows/ci.yml"));
    assert.ok(!files.includes(".github/workflows/docker.yml"), "docker workflow without docker");
    assert.ok(
      !files.some((f) => f.startsWith(".claude/") || f === "AGENTS.md" || f.startsWith("docs/")),
    );
    const ci = fs.readFileSync(path.join(dir, ".github/workflows/ci.yml"), "utf8");
    assert.doesNotMatch(ci, /lint|typecheck|build/);
    assert.doesNotMatch(
      fs.readFileSync(path.join(dir, ".github/pull_request_template.md"), "utf8"),
      /AGENTS|ARCHITECTURE/,
    );
  });

  it("adds every extra", () => {
    const dir = path.join(tmpDir(), "app");
    createProject({
      arch: "clean",
      lang: "ts",
      framework: "fastify",
      extras: EXTRAS.map((e) => e.value),
      dir,
      packageName: "app",
    });
    const files = listFiles(dir);
    for (const file of [
      "eslint.config.mjs",
      ".prettierrc.json",
      "Dockerfile",
      ".dockerignore",
      ".env.example",
    ]) {
      assert.ok(files.includes(file), `missing ${file}`);
    }

    const pkg = readJson(path.join(dir, "package.json"));
    assert.ok(pkg.scripts.lint && pkg.scripts["format:check"]);
    assert.ok(pkg.devDependencies["typescript-eslint"]);
    assert.ok(pkg.dependencies.dotenv);
    assert.match(fs.readFileSync(path.join(dir, "src/config/env.ts"), "utf8"), /dotenv/);
    assert.match(fs.readFileSync(path.join(dir, "Dockerfile"), "utf8"), /npm run build/);
  });

  it("uses the package manager in the README", () => {
    const dir = path.join(tmpDir(), "app");
    createProject({
      arch: "mvc",
      lang: "js",
      framework: "express",
      pm: "pnpm",
      dir,
      packageName: "app",
    });
    assert.match(fs.readFileSync(path.join(dir, "README.md"), "utf8"), /`pnpm dev`/);
  });

  it("generates into an empty existing directory and keeps .git", () => {
    const dir = tmpDir();
    fs.mkdirSync(path.join(dir, ".git"));
    createProject({ arch: "mvc", lang: "js", framework: "express", dir, packageName: "app" });
    assert.ok(fs.existsSync(path.join(dir, "package.json")));
    assert.ok(fs.existsSync(path.join(dir, ".git")));
  });

  it("refuses a non empty directory without touching it", () => {
    const dir = tmpDir();
    fs.writeFileSync(path.join(dir, "keep.txt"), "mine");
    assert.throws(
      () =>
        createProject({ arch: "mvc", lang: "js", framework: "express", dir, packageName: "app" }),
      /not empty/,
    );
    assert.deepEqual(listFiles(dir), ["keep.txt"]);
  });

  it("resolves layers in override order", () => {
    assert.deepEqual(
      resolveLayers({ arch: "mvc", lang: "ts", framework: "nest", extras: ["env"] }),
      ["base", "lang/ts", "mvc/ts/core", "mvc/ts/nest", "extras/env/common", "extras/env/ts"],
    );
  });
});
