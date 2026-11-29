import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { createProject } from "../src/create/index.js";
import { GENERATOR_TYPES, generate } from "../src/generate/index.js";
import { tmpDir } from "./helpers.js";

const project = (config) => {
  const dir = path.join(tmpDir(), "app");
  createProject({ ...config, dir, packageName: "app" });
  return dir;
};

const read = (dir, file) => fs.readFileSync(path.join(dir, file), "utf8");

describe("generate", () => {
  it("creates MVC pieces", () => {
    const dir = project({ arch: "mvc", lang: "ts", framework: "express" });

    assert.deepEqual(generate({ type: "controller", name: "Order", cwd: dir }).files, [
      "src/controllers/order-controller.ts",
    ]);
    assert.deepEqual(generate({ type: "model", name: "order", cwd: dir }).files.sort(), [
      "src/models/order-model.ts",
      "tests/models/order-model.test.ts",
    ]);
    assert.deepEqual(generate({ type: "view", name: "Order", cwd: dir }).files, [
      "src/views/order.ejs",
    ]);
    assert.match(read(dir, "src/controllers/order-controller.ts"), /class OrderController/);
  });

  it("uses the framework specific MVC controller", () => {
    const dir = project({ arch: "mvc", lang: "ts", framework: "nest" });
    const { files, steps } = generate({ type: "controller", name: "Order", cwd: dir });

    assert.deepEqual(files, ["src/controllers/order.controller.ts"]);
    assert.match(read(dir, files[0]), /@Controller\("order"\)/);
    assert.match(steps.join(), /app\.module/);
  });

  it("creates Clean Architecture pieces", () => {
    const dir = project({ arch: "clean", lang: "js", framework: "fastify" });

    generate({ type: "entity", name: "Order", cwd: dir });
    generate({ type: "repository", name: "Order", cwd: dir });
    generate({ type: "usecase", name: "create-order", cwd: dir });
    generate({ type: "controller", name: "Order", cwd: dir });

    for (const file of [
      "src/domain/entities/order.js",
      "tests/domain/order.test.js",
      "src/domain/repositories/order-repository.js",
      "src/infrastructure/repositories/in-memory-order-repository.js",
      "src/application/use-cases/create-order.js",
      "tests/application/create-order.test.js",
      "src/interfaces/http/controllers/order-controller.js",
    ]) {
      assert.ok(fs.existsSync(path.join(dir, file)), `missing ${file}`);
    }
    assert.match(read(dir, "src/application/use-cases/create-order.js"), /class CreateOrder/);
    assert.match(
      read(dir, "src/infrastructure/repositories/in-memory-order-repository.js"),
      /class InMemoryOrderRepository/,
    );
  });

  it("strips a redundant suffix from the name", () => {
    const dir = project({ arch: "clean", lang: "ts", framework: "express" });
    const { files } = generate({ type: "controller", name: "OrderController", cwd: dir });
    assert.deepEqual(files, ["src/interfaces/http/controllers/order-controller.ts"]);
  });

  it("works from a sub directory of the project", () => {
    const dir = project({ arch: "clean", lang: "ts", framework: "express" });
    const { files } = generate({ type: "entity", name: "Order", cwd: path.join(dir, "src") });
    assert.ok(files.includes(path.join("..", "src/domain/entities/order.ts")));
  });

  it("requires the entity before its repository", () => {
    const dir = project({ arch: "clean", lang: "ts", framework: "express" });
    assert.throws(
      () => generate({ type: "repository", name: "Order", cwd: dir }),
      /Create it first with: npm run generate -- entity Order/,
    );
  });

  it("never overwrites files", () => {
    const dir = project({ arch: "clean", lang: "ts", framework: "express" });
    generate({ type: "entity", name: "Order", cwd: dir });
    fs.writeFileSync(path.join(dir, "src/domain/entities/order.ts"), "// mine");

    assert.throws(() => generate({ type: "entity", name: "Order", cwd: dir }), /overwrite/);
    assert.equal(read(dir, "src/domain/entities/order.ts"), "// mine");
  });

  it("rejects unknown types and invalid names", () => {
    const dir = project({ arch: "mvc", lang: "js", framework: "express" });
    assert.throws(() => generate({ type: "entity", name: "Order", cwd: dir }), /Unknown type/);
    assert.throws(() => generate({ type: "model", name: "123", cwd: dir }), /Invalid name/);
  });

  it("fails outside a generated project", () => {
    assert.throws(
      () => generate({ type: "model", name: "Order", cwd: tmpDir() }),
      /auto-architecture.json/,
    );
  });

  it("has a template for every type of every configuration", () => {
    for (const [arch, lang, framework] of [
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
    ]) {
      const dir = project({ arch, lang, framework });
      for (const type of GENERATOR_TYPES[arch]) {
        const { files } = generate({ type, name: "Order", cwd: dir });
        assert.ok(files.length > 0, `${arch}/${lang}/${framework} ${type}`);
        for (const file of files) assert.doesNotMatch(read(dir, file), /__[A-Za-z]+__/, file);
      }
    }
  });
});
