import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import typescript from "typescript";

const sourceDirectory = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(sourceDirectory, "route-query.ts"), "utf8");
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
}).outputText;
const exports = {};
const services = {
  createBriefHref: (service, offer, project) =>
    `/brief?${new URLSearchParams({
      service,
      package: offer,
      ...(project ? { project } : {}),
    })}`,
  createConfirmationHref: (project) =>
    `/confirmation?${new URLSearchParams({ project })}`,
  createConsultationHref: (service, offer, project) =>
    `/consultation?${new URLSearchParams({
      service,
      package: offer,
      ...(project ? { project } : {}),
    })}`,
  createServiceCategoryHref: (category) => `/services/${category}`,
  getPackage: (_service, id) =>
    id === "starter" ? { id } : undefined,
  getService: (id) =>
    id === "website-development" ? { id } : undefined,
  getServiceCategory: () => undefined,
};
vm.runInNewContext(compiled, {
  exports,
  URL,
  URLSearchParams,
  require(name) {
    return name === "@/data/services" ? services : {};
  },
});

test("safe authentication return preserves a validated project resume URL", () => {
  const projectId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const resumeHref = `/consultation?service=website-development&package=starter&project=${projectId}`;
  assert.equal(exports.getSafeReturnTo(resumeHref), resumeHref);
  assert.equal(
    exports.getSafeReturnTo(
      `/brief?service=website-development&package=starter&project=${projectId}`,
    ),
    `/brief?service=website-development&package=starter&project=${projectId}`,
  );
});

test("safe authentication return rejects unknown selections and malformed project IDs", () => {
  assert.equal(
    exports.getSafeReturnTo(
      "/consultation?service=website-development&package=invalid",
    ),
    "/",
  );
  assert.equal(
    exports.getSafeReturnTo(
      "/consultation?service=website-development&package=starter&project=other",
    ),
    "/",
  );
});
