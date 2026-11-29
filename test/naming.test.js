import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  resolveProject,
  suggestProjectName,
  toCamelCase,
  toKebabCase,
  toPackageName,
  toPascalCase,
  validateProjectName,
} from "../src/naming.js";
import { tmpDir } from "./helpers.js";

describe("validateProjectName", () => {
  it("accepts valid names", () => {
    const cwd = tmpDir();
    for (const name of ["app", "My_App", "my-app.v2", "1app"]) {
      assert.equal(validateProjectName(name, cwd), null, name);
    }
  });

  it("rejects invalid names", () => {
    const cwd = tmpDir();
    for (const name of ["../x", "a/b", "my app", "-app", ".hidden", ""]) {
      assert.notEqual(validateProjectName(name, cwd), null, name);
    }
  });

  it("rejects existing paths", () => {
    const cwd = tmpDir();
    fs.mkdirSync(path.join(cwd, "taken"));
    assert.match(validateProjectName("taken", cwd), /already exists/);
  });

  it('accepts "." only for an empty directory (ignoring .git)', () => {
    const cwd = tmpDir();
    fs.mkdirSync(path.join(cwd, ".git"));
    assert.equal(validateProjectName(".", cwd), null);
    fs.writeFileSync(path.join(cwd, "file.txt"), "");
    assert.match(validateProjectName(".", cwd), /not empty/);
  });
});

describe("resolveProject", () => {
  it("uses the current directory for '.'", () => {
    const cwd = path.join(tmpDir(), "My Folder");
    fs.mkdirSync(cwd);
    assert.deepEqual(resolveProject(".", cwd), { dir: cwd, packageName: "my-folder" });
  });

  it("creates a lowercase package name", () => {
    assert.equal(resolveProject("MyApp", "/tmp").packageName, "myapp");
    assert.equal(toPackageName("__weird name!!"), "weird-name");
  });
});

describe("case helpers", () => {
  it("converts between cases", () => {
    for (const input of [
      "create order",
      "create-order",
      "createOrder",
      "CreateOrder",
      "CREATE_ORDER",
    ]) {
      assert.equal(toPascalCase(input), "CreateOrder", input);
      assert.equal(toCamelCase(input), "createOrder", input);
      assert.equal(toKebabCase(input), "create-order", input);
    }
    assert.equal(toKebabCase("HTTPServer"), "http-server");
  });
});

describe("suggestProjectName", () => {
  it("keeps a free name and suggests the next free numbered one", () => {
    const cwd = tmpDir();
    assert.equal(suggestProjectName("my-app", cwd), "my-app");
    fs.mkdirSync(path.join(cwd, "my-app"));
    assert.equal(suggestProjectName("my-app", cwd), "my-app-2");
    fs.mkdirSync(path.join(cwd, "my-app-2"));
    assert.equal(suggestProjectName("my-app", cwd), "my-app-3");
    assert.equal(suggestProjectName("my-app-2", cwd), "my-app-3");
  });

  it("mentions the suggestion when the name is taken", () => {
    const cwd = tmpDir();
    fs.mkdirSync(path.join(cwd, "shop"));
    assert.match(validateProjectName("shop", cwd), /never overwritten.*"shop-2"/);
  });
});
