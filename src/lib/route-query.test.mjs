import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import typescript from "typescript";

const source = readFileSync(new URL("./route-query.ts", import.meta.url), "utf8");
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;
const exports = {};
vm.runInNewContext(compiled, {
  URL,
  URLSearchParams,
  exports,
  require(name) {
    if (name === "@/data/services") {
      return {
        createBriefHref: () => "/brief",
        createConfirmationHref: () => "/confirmation",
        createConsultationHref: () => "/consultation",
        createServiceCategoryHref: () => "/services/known",
        getPackage: () => undefined,
        getService: () => undefined,
        getServiceCategory: () => undefined,
      };
    }
    throw new Error(`Unexpected dependency: ${name}`);
  },
});

test("admin login return is limited to the exact admin root path", () => {
  assert.equal(exports.getSafeReturnTo("/admin"), "/admin");
  assert.equal(exports.getSafeReturnTo("/admin?next=https://evil.example"), "/");
  assert.equal(exports.getSafeReturnTo("//evil.example/admin"), "/");
  assert.equal(exports.getSafeReturnTo("/account"), "/account");
  assert.equal(exports.getSafeReturnTo("/spellcast"), "/spellcast");
  assert.equal(exports.getSafeReturnTo("/spellcast?unexpected=1"), "/");
});
