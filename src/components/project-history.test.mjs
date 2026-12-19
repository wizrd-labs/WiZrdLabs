import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import vm from "node:vm";
import typescript from "typescript";

const sourceDirectory = dirname(fileURLToPath(import.meta.url));
const nodeRequire = createRequire(import.meta.url);
const catalogueExports = loadTypeScriptModule(
  join(sourceDirectory, "../data/catalogue.ts"),
);
const serviceExports = loadTypeScriptModule(
  join(sourceDirectory, "../data/services.ts"),
);
const { ProjectHistory } = loadTypeScriptModule(
  join(sourceDirectory, "project-history.tsx"),
);

function loadTypeScriptModule(path) {
  const source = readFileSync(path, "utf8");
  const compiled = typescript.transpileModule(source, {
    compilerOptions: {
      jsx: typescript.JsxEmit.ReactJSX,
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  const moduleRequire = (specifier) => {
    if (specifier === "@/data/catalogue") {
      return catalogueExports;
    }
    if (specifier === "@/data/services") {
      return serviceExports;
    }
    if (specifier === "next/link") {
      return {
        __esModule: true,
        default: function Link({ href, children, ...props }) {
          return React.createElement("a", { href, ...props }, children);
        },
      };
    }
    return nodeRequire(specifier);
  };
  vm.runInNewContext(compiled, {
    exports,
    require: moduleRequire,
    URLSearchParams,
  });
  return exports;
}

function renderHistory(projects, error = false) {
  return renderToStaticMarkup(
    React.createElement(ProjectHistory, {
      authorName: "Example Customer",
      avatarUrl: null,
      error,
      projects,
    }),
  );
}

test("empty project history has a clear empty state", () => {
  const html = renderHistory([]);

  assert.match(html, /You do not have any saved projects yet\./);
  assert.doesNotMatch(html, /View project/);
});

test("submitted project history links use the confirmation route", () => {
  const projectId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const html = renderHistory([
    {
      id: projectId,
      service_name_snapshot: "Website Development",
      offer_name_snapshot: "Launch Website",
      status: "submitted",
      created_at: "2026-12-15T10:00:00.000Z",
      updated_at: "2026-12-16T10:00:00.000Z",
      business_context: "must not be rendered",
      idempotency_key: "must not be rendered",
    },
  ]);

  assert.match(html, /Website Development/);
  assert.match(html, /Launch Website/);
  assert.match(html, /Example Customer/);
  assert.match(html, /Submitted/);
  assert.match(html, new RegExp(`/confirmation\\?project=${projectId}`));
  assert.doesNotMatch(html, /must not be rendered/);
});

test("legacy consultation rows are excluded from My Projects", () => {
  const html = renderHistory([
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      service_name_snapshot: "Website Development",
      offer_name_snapshot: "Launch Website",
      status: "consultation",
      created_at: "2026-12-15T10:00:00.000Z",
      updated_at: "2026-12-16T10:00:00.000Z",
    },
  ]);

  assert.match(html, /You do not have any saved projects yet\./);
  assert.doesNotMatch(html, /Website Development/);
  assert.doesNotMatch(html, /View project/);
});

test("project history query failures are shown as errors, not an empty list", () => {
  const html = renderHistory([], true);

  assert.match(
    html,
    /Your project history could not be loaded\. Please try again later\./,
  );
  assert.doesNotMatch(html, /You do not have any saved projects yet\./);
});
