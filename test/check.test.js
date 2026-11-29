import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { RULES, checkFile, checkProject, parseImports } from "../src/check/index.js";
import { createProject } from "../src/create/index.js";
import { GENERATOR_TYPES, generate } from "../src/generate/index.js";
import { tmpDir } from "./helpers.js";

const COMBOS = [
  ["mvc", "js", "express"],
  ["mvc", "js", "fastify"],
  ["mvc", "ts", "express"],
  ["mvc", "ts", "fastify"],
  ["mvc", "ts", "nest"],
  ["clean", "js", "express"],
  ["clean", "js", "fastify"],
  ["clean", "ts", "express"],
  ["clean", "ts", "fastify"],
  ["clean", "ts", "nest"],
];

describe("parseImports", () => {
  it("finds static, multi-line, side-effect and dynamic imports with their lines", () => {
    const code = [
      'import a from "a";',
      "import {",
      "  b,",
      "  c,",
      '} from "./b.js";',
      'import "./side-effect.js";',
      'export * from "./reexport.js";',
      'const lazy = await import("./lazy.js");',
    ].join("\n");
    assert.deepEqual(
      parseImports(code).map(({ specifier, line }) => [specifier, line]),
      [
        ["a", 1],
        ["./b.js", 5],
        ["./side-effect.js", 6],
        ["./reexport.js", 7],
        ["./lazy.js", 8],
      ],
    );
  });

  it("marks type-only imports and ignores comments", () => {
    const code = [
      'import type { User } from "./user.js";',
      '/** @param {import("../infra/x.js").X} x */',
      '// import nope from "nope";',
      'const url = "http://localhost:3333";',
    ].join("\n");
    assert.deepEqual(parseImports(code), [{ specifier: "./user.js", line: 1, typeOnly: true }]);
  });
});

describe("checkFile", () => {
  const rules = RULES.clean;

  it("allows inward dependencies and Node built-ins", () => {
    const code =
      'import { randomUUID } from "node:crypto";\nimport { User } from "../../domain/entities/user.js";';
    assert.deepEqual(checkFile(rules, "src/application/use-cases/create-user.ts", code), []);
    assert.deepEqual(checkFile(rules, "src/domain/entities/user.ts", 'import fs from "fs";'), []);
  });

  it("reports outward dependencies, packages in the core and framework leaks", () => {
    const domain = checkFile(
      rules,
      "src/domain/entities/user.ts",
      'import express from "express";\nimport { X } from "../../application/x.js";',
    );
    assert.deepEqual(
      domain.map(({ line, rule }) => [line, rule]),
      [
        [1, "packages"],
        [2, "layers"],
      ],
    );
    const interfaces = checkFile(
      rules,
      "src/interfaces/http/controllers/x.ts",
      'import { FastifyReply } from "fastify";',
    );
    assert.equal(interfaces[0].rule, "framework");
  });

  it("ignores type-only imports for layer rules", () => {
    const code = 'import type { Container } from "../../main/container.js";';
    assert.deepEqual(checkFile(rules, "src/infrastructure/http/routes.ts", code), []);
  });

  it("reports process.env outside src/config", () => {
    assert.equal(
      checkFile(rules, "src/main/app.ts", "const port = process.env.PORT;")[0].rule,
      "config",
    );
    assert.deepEqual(checkFile(rules, "src/config/env.ts", "const port = process.env.PORT;"), []);
  });

  it("applies the MVC rules", () => {
    const model = checkFile(
      RULES.mvc,
      "src/models/product-model.js",
      'import { Router } from "express";\nimport x from "../controllers/x.js";',
    );
    assert.deepEqual(
      model.map((v) => v.rule),
      ["framework", "layers"],
    );
    assert.deepEqual(
      checkFile(RULES.mvc, "src/controllers/x.js", 'import { M } from "../models/m.js";'),
      [],
    );
  });
});

describe("checkProject", () => {
  for (const [arch, lang, framework] of COMBOS) {
    it(`finds no violation in a generated ${arch} + ${lang} + ${framework} project`, () => {
      const dir = path.join(tmpDir(), "app");
      createProject({ arch, lang, framework, extras: ["env"], dir, packageName: "app" });
      for (const type of GENERATOR_TYPES[arch]) generate({ type, name: "Order", cwd: dir });

      const result = checkProject(dir);
      assert.ok(result.files > 5);
      assert.deepEqual(result.violations, []);
    });
  }

  it("reports violations with file and line, sorted", () => {
    const dir = path.join(tmpDir(), "app");
    createProject({ arch: "clean", lang: "ts", framework: "express", dir, packageName: "app" });
    const file = path.join(dir, "src/domain/entities/user.ts");
    fs.appendFileSync(
      file,
      '\nimport express from "express";\nexport const secret = process.env.SECRET;\n',
    );

    const { violations } = checkProject(path.join(dir, "src"));
    assert.deepEqual(
      violations.map(({ file, rule }) => [file, rule]),
      [
        ["src/domain/entities/user.ts", "packages"],
        ["src/domain/entities/user.ts", "config"],
      ],
    );
    assert.ok(violations[0].line < violations[1].line);
  });
});
