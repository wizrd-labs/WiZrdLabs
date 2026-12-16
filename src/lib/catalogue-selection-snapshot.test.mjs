import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import typescript from "typescript";

const sourceDirectory = dirname(fileURLToPath(import.meta.url));

function loadTypeScriptModule(path) {
  const source = readFileSync(path, "utf8");
  const compiled = typescript.transpileModule(source, {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    require: (specifier) => {
      if (specifier === "server-only") {
        return {};
      }
      throw new Error(`Unexpected module import: ${specifier}`);
    },
  });
  return exports;
}

const { createCatalogueSelectionSnapshot } = loadTypeScriptModule(
  join(sourceDirectory, "catalogue-selection-snapshot.ts"),
);
const catalogue = loadTypeScriptModule(
  join(sourceDirectory, "../data/catalogue.ts"),
);
const toPlainJson = (value) => JSON.parse(JSON.stringify(value));

function stableStringify(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(", ")}]`;
  }

  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}: ${stableStringify(value[key])}`)
    .join(", ")}}`;
}

test("snapshots preserve every canonical offer's commercial fields", () => {
  let offerCount = 0;
  for (const service of catalogue.serviceCategories.flatMap(
    (category) => category.services,
  )) {
    for (const offer of [...service.packages, ...service.standaloneOffers]) {
      const snapshot = toPlainJson(
        createCatalogueSelectionSnapshot(
          catalogue.catalogueVersion,
          service,
          offer,
        ),
      );

      assert.equal(snapshot.catalogueVersion, catalogue.catalogueVersion);
      assert.deepEqual(snapshot.service, {
        id: service.id,
        name: service.name,
        commercialTerms: toPlainJson(service.commercialTerms),
      });
      assert.deepEqual(snapshot.offer, {
        id: offer.id,
        type: offer.kind,
        name: offer.name,
        price: toPlainJson(offer.price),
        scope: toPlainJson(offer.scope),
        timeline: offer.timeline,
        revisionAllowance: offer.revisionAllowance,
        supportPeriod: offer.supportPeriod,
      });
      assert.equal("legacyIds" in snapshot.offer, false);
      assert.equal("serviceId" in snapshot.offer, false);
      assert.ok(
        Buffer.byteLength(stableStringify(snapshot), "utf8") <= 65_536,
        `${offer.id} snapshot exceeds the database size limit`,
      );
      offerCount += 1;
    }
  }
  assert.equal(offerCount, 90);
});

test("snapshots preserve explicitly unspecified commercial values as null", () => {
  const services = catalogue.serviceCategories
    .flatMap((category) => category.services)
  const websiteService = services.find(
    (entry) => entry.id === "website-development",
  );
  const websiteOffer = websiteService.packages.find(
    (entry) => entry.id === "website-development-package-04",
  );
  const websiteSnapshot = toPlainJson(
    createCatalogueSelectionSnapshot(
      catalogue.catalogueVersion,
      websiteService,
      websiteOffer,
    ),
  );

  assert.equal(websiteSnapshot.offer.price.billingPeriod, "unspecified");
  assert.equal(websiteSnapshot.offer.timeline, null);
  assert.equal(websiteSnapshot.offer.revisionAllowance, null);
  assert.equal(websiteSnapshot.offer.supportPeriod, null);

  const videoService = services.find((entry) => entry.id === "video-content");
  const customFilmingOffer = videoService.standaloneOffers.find(
    (entry) => entry.id === "video-content-standalone-04",
  );
  const filmingSnapshot = toPlainJson(
    createCatalogueSelectionSnapshot(
      catalogue.catalogueVersion,
      videoService,
      customFilmingOffer,
    ),
  );

  assert.equal(filmingSnapshot.offer.price.amount, null);
  assert.equal(filmingSnapshot.offer.price.pricingMode, "custom");
  assert.equal(filmingSnapshot.offer.price.billingPeriod, "unspecified");
});

test("later catalogue mutations cannot change an existing snapshot", () => {
  const service = catalogue.serviceCategories
    .flatMap((category) => category.services)
    .find((entry) => entry.id === "website-development");
  const offer = service.packages.find(
    (entry) => entry.id === "website-development-package-01",
  );
  const snapshot = createCatalogueSelectionSnapshot(
    catalogue.catalogueVersion,
    service,
    offer,
  );

  offer.name = "Changed catalogue name";
  offer.price.amount = 1;
  offer.scope[0].text = "Changed scope";
  offer.scope[0].tags.push("excluded");
  service.commercialTerms.sourceText = "Changed commercial terms";
  service.commercialTerms.statements[0].text = "Changed payment terms";
  service.commercialTerms.statements[0].tags.push("general");

  const detachedSnapshot = toPlainJson(snapshot);
  assert.equal(detachedSnapshot.offer.name, "Launch Website");
  assert.equal(detachedSnapshot.offer.price.amount, 499);
  assert.equal(
    detachedSnapshot.offer.scope[0].text,
    "One custom single-page website, up to 7 sections.",
  );
  assert.deepEqual(detachedSnapshot.offer.scope[0].tags, [
    "included",
    "fixed-limit",
  ]);
  assert.notEqual(
    detachedSnapshot.service.commercialTerms.sourceText,
    service.commercialTerms.sourceText,
  );
  assert.notEqual(
    detachedSnapshot.service.commercialTerms.statements[0].text,
    service.commercialTerms.statements[0].text,
  );
  assert.deepEqual(
    detachedSnapshot.service.commercialTerms.statements[0].tags,
    ["payment"],
  );
});
