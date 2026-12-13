import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const root = process.cwd();
const cataloguePath = resolve(root, "src/data/catalogue.ts");
const specificationPath = resolve(
  root,
  "docs/approved-service-catalogue-v1.md",
);
const temporaryDirectory = await mkdtemp(
  join(tmpdir(), "wizrd-service-catalogue-"),
);

function assertCatalogueRelationships(categories) {
  const serviceIds = [];
  const offerIds = [];
  const services = [];
  const offers = [];

  for (const category of categories) {
    assert.ok(category.id.trim(), "Category IDs must be non-empty.");
    for (const service of category.services) {
      services.push(service);
      serviceIds.push(service.id);
      assert.equal(service.categoryId, category.id);
      for (const [expectedKind, serviceOffers] of [
        ["package", service.packages],
        ["standalone", service.standaloneOffers],
      ]) {
        for (const offer of serviceOffers) {
          offers.push(offer);
          offerIds.push(offer.id);
          assert.ok(offer.id.trim(), "Offer IDs must be non-empty.");
          assert.equal(offer.kind, expectedKind);
          assert.equal(
            offer.serviceId,
            service.id,
            `${offer.id} must reference its owning service.`,
          );
        }
      }
    }
  }

  const allIds = [
    ...categories.map((category) => category.id),
    ...serviceIds,
    ...offerIds,
  ];
  assert.ok(allIds.every((id) => typeof id === "string" && id.trim()));
  assert.equal(new Set(allIds).size, allIds.length, "IDs must be globally unique.");

  const knownServiceIds = new Set(serviceIds);
  for (const offer of offers) {
    assert.ok(
      knownServiceIds.has(offer.serviceId),
      `${offer.id} references an unknown service.`,
    );
  }

  return { services, offers };
}

try {
  const source = await readFile(cataloguePath, "utf8");
  const questionsPath = resolve(root, "src/data/consultation-questions.ts");
  const questionsSource = await readFile(questionsPath, "utf8");
  const result = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: "catalogue.ts",
    reportDiagnostics: true,
  });
  const errors = (result.diagnostics ?? []).filter(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
  );

  if (errors.length > 0) {
    throw new Error(
      ts.formatDiagnosticsWithColorAndContext(errors, {
        getCurrentDirectory: () => root,
        getCanonicalFileName: (fileName) => fileName,
        getNewLine: () => "\n",
      }),
    );
  }

  const compiledPath = join(temporaryDirectory, "catalogue.mjs");
  await writeFile(compiledPath, result.outputText, "utf8");
  const { catalogueVersion, formatPrice, serviceCategories } = await import(
    pathToFileURL(compiledPath).href
  );
  const questionsResult = ts.transpileModule(questionsSource, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: "consultation-questions.ts",
  });
  const questionsCompiledPath = join(
    temporaryDirectory,
    "consultation-questions.mjs",
  );
  await writeFile(
    questionsCompiledPath,
    questionsResult.outputText,
    "utf8",
  );
  const { consultationQuestions } = await import(
    pathToFileURL(questionsCompiledPath).href
  );
  const specification = await readFile(specificationPath, "utf8");

  assert.equal(catalogueVersion, "1");
  assert.equal(serviceCategories.length, 3, "Expected exactly 3 categories.");

  const expectedCategoryCounts = new Map([
    ["software", 10],
    ["brand", 5],
    ["growth", 5],
  ]);
  const expectedCategoryNames = new Map([
    ["software", "Software & Digital Systems"],
    ["brand", "Branding & Design"],
    ["growth", "Marketing, Content & Growth"],
  ]);
  const expectedServiceIds = new Set([
    "website-development",
    "ecommerce-solutions",
    "mobile-app-development",
    "booking-scheduling",
    "crm-systems",
    "client-portal-solutions",
    "invoicing-solutions",
    "stock-inventory-management",
    "pos-systems",
    "automation-ai",
    "logo-design",
    "brand-identity",
    "marketing-materials",
    "packaging-product-design",
    "social-media-branding",
    "seo",
    "paid-advertising",
    "content-creation",
    "video-content",
    "email-marketing",
  ]);
  const activeServiceIds = [];
  const corePackages = [];
  const standaloneOffers = [];

  for (const category of serviceCategories) {
    assert.equal(category.name, expectedCategoryNames.get(category.id));
    assert.equal(
      category.services.length,
      expectedCategoryCounts.get(category.id),
      `Unexpected service count in ${category.id}.`,
    );

    for (const service of category.services) {
      assert.equal(service.categoryId, category.id);
      assert.ok(service.id && service.name);
      assert.ok(service.commercialTerms.sourceText.trim());
      assert.ok(service.commercialTerms.statements.length > 0);
      assert.equal(service.packages.length, 4);
      activeServiceIds.push(service.id);

      for (const offer of service.packages) {
        corePackages.push(offer);
        assert.equal(offer.kind, "package");
        assert.equal(offer.serviceId, service.id);
      }

      for (const offer of service.standaloneOffers) {
        standaloneOffers.push(offer);
        assert.equal(offer.kind, "standalone");
        assert.equal(offer.serviceId, service.id);
      }
    }
  }

  assertCatalogueRelationships(serviceCategories);

  const specServices = [
    ...specification.matchAll(/^## \d+\. (.+?) \(`([^`]+)`\)$/gm),
  ];
  assert.equal(specServices.length, 20);
  const servicesById = new Map(
    serviceCategories.flatMap((category) =>
      category.services.map((service) => [service.id, service]),
    ),
  );
  const parseSpecPrice = (text) => {
    const priceText = text.trim().replace(/[.:]$/, "");
    if (/^custom quotation$/i.test(priceText)) {
      return {
        amount: null,
        pricingMode: "custom",
        billingPeriod: "unspecified",
      };
    }

    const startingPrice = priceText.match(/starting at \$([\d,]+)/i);
    if (startingPrice) {
      return {
        amount: Number(startingPrice[1].replaceAll(",", "")),
        pricingMode: "starting",
        billingPeriod: /\/month/i.test(priceText) ? "monthly" : "unspecified",
      };
    }

    const fixedPrice = priceText.match(/\$([\d,]+)/);
    assert.ok(fixedPrice, `Could not parse approved price: ${text}`);
    return {
      amount: Number(fixedPrice[1].replaceAll(",", "")),
      pricingMode: "fixed",
      billingPeriod: /\/month/i.test(priceText)
        ? "monthly"
        : /one-time/i.test(priceText)
          ? "one-time"
          : "unspecified",
    };
  };

  for (const [index, match] of specServices.entries()) {
    const [, name, id] = match;
    const nextStart = specServices[index + 1]?.index ?? specification.length;
    const block = specification.slice(match.index, nextStart);
    const service = servicesById.get(id);
    assert.ok(service, `Missing approved service ${id}.`);
    assert.equal(service.name, name);

    const packageSpecs = [
      ...block.matchAll(/^### (.+?) — (.+)$/gm),
    ].filter(([, title]) => !title.startsWith("Standalone"));
    assert.equal(packageSpecs.length, 4, `${id} must have four approved packages.`);
    const commercialTerms = block.match(/^\*\*Commercial terms:\*\* (.+)$/m);
    assert.ok(commercialTerms, `${id} is missing approved commercial terms.`);
    assert.equal(service.commercialTerms.sourceText, commercialTerms[1]);

    for (const packageSpec of packageSpecs) {
      const [, packageName, approvedPrice] = packageSpec;
      const offer = service.packages.find((item) => item.name === packageName);
      assert.ok(offer, `${id} is missing package ${packageName}.`);
      assert.equal(offer.name, packageName);
      assert.deepEqual(
        {
          amount: offer.price.amount,
          pricingMode: offer.price.pricingMode,
          billingPeriod: offer.price.billingPeriod,
        },
        parseSpecPrice(approvedPrice),
        `${offer.id} differs from the approved price.`,
      );
    }

    const standaloneSpecs = [];
    for (const heading of block.matchAll(/^### Standalone offer: (.+?) — (.+)$/gm)) {
      standaloneSpecs.push([heading[1], heading[2]]);
    }
    const listHeading = block.indexOf("### Standalone offers");
    if (listHeading >= 0) {
      const sectionEnd = block.indexOf("**Commercial terms:**", listHeading);
      const standaloneSection = block.slice(
        listHeading,
        sectionEnd < 0 ? block.length : sectionEnd,
      );
      for (const [, offerName, approvedPrice] of standaloneSection.matchAll(
        /^- \*\*(.+?) — (.+?)\*\*/gm,
      )) {
        standaloneSpecs.push([offerName, approvedPrice]);
      }
    }

    assert.equal(
      standaloneSpecs.length,
      service.standaloneOffers.length,
      `${id} standalone-offer count differs from the approved specification.`,
    );
    for (const [offerName, approvedPrice] of standaloneSpecs) {
      const offer = service.standaloneOffers.find((item) => item.name === offerName);
      assert.ok(offer, `${id} is missing standalone offer ${offerName}.`);
      assert.equal(offer.name, offerName);
      assert.deepEqual(
        {
          amount: offer.price.amount,
          pricingMode: offer.price.pricingMode,
          billingPeriod: offer.price.billingPeriod,
        },
        parseSpecPrice(approvedPrice),
        `${offer.id} differs from the approved price.`,
      );
    }
  }

  assert.equal(activeServiceIds.length, 20);
  assert.equal(new Set(activeServiceIds).size, activeServiceIds.length);
  assert.deepEqual(new Set(activeServiceIds), expectedServiceIds);
  assert.equal(
    Object.keys(consultationQuestions).length,
    20,
    "Every active service must have a consultation question configuration.",
  );
  for (const serviceId of activeServiceIds) {
    const questions = consultationQuestions[serviceId];
    assert.ok(
      Array.isArray(questions) && questions.length >= 7,
      `${serviceId} needs a complete service-specific consultation configuration.`,
    );
    const questionIds = questions.map((question) => question.id);
    assert.equal(
      new Set(questionIds).size,
      questionIds.length,
      `${serviceId} has duplicate consultation question IDs.`,
    );
    assert.ok(
      questions.every(
        (question) =>
          typeof question.id === "string" &&
          question.id.trim().length > 0 &&
          typeof question.label === "string" &&
          question.label.trim().length > 0 &&
          ["text", "textarea", "select", "checkbox", "number"].includes(
            question.type,
          ),
      ),
      `${serviceId} contains an invalid consultation question definition.`,
    );
  }
  assert.equal(corePackages.length, 80);
  assert.equal(standaloneOffers.length, 10);
  assert.equal(new Set(corePackages.map((offer) => offer.id)).size, 80);
  assert.equal(
    new Set(standaloneOffers.map((offer) => offer.id)).size,
    standaloneOffers.length,
  );

  const allOffers = [...corePackages, ...standaloneOffers];
  assert.equal(
    new Set(allOffers.map((offer) => offer.id)).size,
    allOffers.length,
    "Offer IDs must be unique across packages and standalone offers.",
  );

  for (const offer of allOffers) {
    assert.ok(offer.name && offer.id);
    assert.ok(Object.hasOwn(offer, "timeline"));
    assert.ok(Object.hasOwn(offer, "revisionAllowance"));
    assert.ok(Object.hasOwn(offer, "supportPeriod"));
    if (offer.kind === "package") {
      assert.ok(offer.scope.length > 0, `${offer.id} has no scope statements.`);
    }
    assert.ok(
      offer.scope.every(
        (statement) => {
          const isExcluded = statement.tags.includes("excluded");
          return (
            statement.text.trim() &&
            statement.tags.length > 0 &&
            (isExcluded
              ? !statement.tags.includes("included")
              : statement.tags.includes("included"))
          );
        },
      ),
      `${offer.id} contains an invalid scope classification.`,
    );

    const { amount, billingPeriod, currency, pricingMode } = offer.price;
    assert.equal(currency, "USD");
    assert.ok(
      ["fixed", "starting", "custom"].includes(pricingMode),
      `${offer.id} has an invalid pricing mode.`,
    );
    assert.ok(
      ["one-time", "monthly", "unspecified"].includes(billingPeriod),
      `${offer.id} has an invalid billing period.`,
    );

    if (pricingMode === "custom") {
      assert.equal(amount, null, `${offer.id} custom price must not have an amount.`);
      assert.equal(billingPeriod, "unspecified");
    } else {
      assert.ok(
        typeof amount === "number" && Number.isFinite(amount) && amount > 0,
        `${offer.id} must have a positive numeric price.`,
      );
    }

  }

  const packagesWithoutScope = corePackages.filter(
    (offer) => offer.scope.length === 0,
  );
  const standaloneOffersWithoutScope = standaloneOffers.filter(
    (offer) => offer.scope.length === 0,
  );
  assert.equal(packagesWithoutScope.length, 0);
  assert.deepEqual(
    standaloneOffersWithoutScope.map((offer) => offer.id),
    ["email-marketing-standalone-03"],
    "Keep source omissions explicit rather than inventing standalone scope.",
  );

  const offerByName = (serviceId, offerName) => {
    const service = servicesById.get(serviceId);
    assert.ok(service, `Missing service ${serviceId}.`);
    const offer = service.packages.find((item) => item.name === offerName);
    assert.ok(offer, `Missing package ${serviceId}/${offerName}.`);
    return offer;
  };
  const contentEssentials = offerByName("content-creation", "Content Essentials");
  const videoEssentials = offerByName("video-content", "Video Essentials");
  assert.equal(
    contentEssentials.timeline,
    "7–10 business days after brief and required assets are received.",
  );
  assert.equal(
    videoEssentials.timeline,
    "7–10 business days after usable footage and brief are received.",
  );
  for (const offer of [contentEssentials, videoEssentials]) {
    assert.ok(
      offer.scope.every(
        (statement) => !/7–10 business days after/.test(statement.text),
      ),
      `${offer.id} must not duplicate its timeline in scope.`,
    );
  }

  const chatbotScope = allOffers.flatMap((offer) => offer.scope).find(
    (statement) => statement.text === "No generative AI chatbot in this package.",
  );
  assert.ok(chatbotScope, "The chatbot exclusion must remain in the catalogue.");
  assert.ok(chatbotScope.tags.includes("excluded"));
  assert.ok(!chatbotScope.tags.includes("included"));
  assert.deepEqual(
    allOffers
      .flatMap((offer) => offer.scope)
      .filter((statement) => statement.tags.includes("excluded"))
      .map((statement) => statement.text),
    ["No generative AI chatbot in this package."],
    "Only approved exclusions may use the excluded scope classification.",
  );

  const termsByText = new Map(
    serviceCategories.flatMap((category) =>
      category.services.flatMap((service) =>
        service.commercialTerms.statements.map((statement) => [
          statement.text,
          statement.tags,
        ]),
      ),
    ),
  );
  const allowedCommercialTags = new Set([
    "payment",
    "customer-responsibility",
    "exclusion",
    "third-party-cost",
    "qualification",
    "general",
  ]);
  for (const category of serviceCategories) {
    for (const service of category.services) {
      for (const statement of service.commercialTerms.statements) {
        assert.ok(statement.text.trim());
        assert.ok(statement.tags.length > 0);
        assert.ok(
          statement.tags.every((tag) => allowedCommercialTags.has(tag)),
          `Invalid commercial-term classification for ${service.id}: ${statement.text}`,
        );
      }
    }
  }
  const assertCommercialTag = (text, tag) => {
    const tags = termsByText.get(text);
    assert.ok(tags, `Missing commercial term: ${text}`);
    assert.ok(tags.includes(tag), `${text} must be tagged ${tag}.`);
  };
  for (const statement of [
    "50% deposit / 50% before production launch and handover.",
    "Monthly management fees paid in advance with a 3-month initial commitment",
    "Monthly fees paid in advance for each defined production cycle",
    "custom projects by milestones.",
    "standalone/custom milestones.",
    "Client pays advertising platforms directly.",
    "Ad spend is separate and is not collected, held or marked up by WiZrd Labs.",
    "Platform/user licences, SMS/WhatsApp, premium integrations, API development, data cleanup, hosting and administration are separate.",
    "excess footage, multiple camera feeds or footage recovery are separately quoted.",
    "reshoots, replacement footage, new concepts and extra versions cost extra.",
  ]) {
    assertCommercialTag(statement, "payment");
  }
  for (const statement of [
    "No private blog networks, spam backlinks, fake reviews or manipulative tactics.",
    "No purchased, scraped or unsolicited lists.",
    "Stop campaigns if legitimate list use cannot be demonstrated.",
  ]) {
    assertCommercialTag(statement, "qualification");
  }
  for (const tag of [
    "payment",
    "customer-responsibility",
    "third-party-cost",
  ]) {
    assertCommercialTag("Client pays advertising platforms directly.", tag);
  }
  for (const tag of ["payment", "exclusion", "third-party-cost"]) {
    assertCommercialTag(
      "Ad spend is separate and is not collected, held or marked up by WiZrd Labs.",
      tag,
    );
  }
  assertCommercialTag("feedback must be consolidated.", "customer-responsibility");
  assertCommercialTag("Brand Identity's limited social templates are not to be double-charged", "payment");
  for (const statement of [
    "Excludes website development/redesign, extensive copywriting/article production, paid ads/ad spend, paid backlinks, purchased reviews, hosting, premium subscriptions, translation and major development.",
    "Excludes monthly content creation, captions/copywriting, publishing, account/community management, paid ads/ad spend, analytics reporting, influencer campaigns and video production.",
    "Excludes video production, professional photography, influencer content, publishing/scheduling, social account/community management, paid ads/media spend, email campaigns, website development, extensive SEO, translation and third-party subscriptions.",
  ]) {
    assert.ok(
      !termsByText.get(statement)?.includes("payment"),
      "An exclusion mentioning paid ads must not be misclassified as a payment term.",
    );
  }

  const reorderedCategories = serviceCategories.map((category) => ({
    ...category,
    services: category.services.map((service) => ({
      ...service,
      packages: [...service.packages].reverse(),
    })),
  }));
  assertCatalogueRelationships(reorderedCategories);

  assert.equal(formatPrice({
    amount: 499,
    currency: "USD",
    pricingMode: "fixed",
    billingPeriod: "one-time",
  }), "$499");
  assert.equal(formatPrice({
    amount: 999,
    currency: "USD",
    pricingMode: "fixed",
    billingPeriod: "monthly",
  }), "$999 / month");
  assert.equal(formatPrice({
    amount: 3500,
    currency: "USD",
    pricingMode: "starting",
    billingPeriod: "unspecified",
  }), "$3,500+");
  assert.equal(formatPrice({
    amount: null,
    currency: "USD",
    pricingMode: "custom",
    billingPeriod: "unspecified",
  }), "Custom quotation");

  const missingTimelines = allOffers.filter((offer) => !offer.timeline).length;
  const missingRevisionAllowances = allOffers.filter(
    (offer) => !offer.revisionAllowance,
  ).length;
  const missingSupportPeriods = allOffers.filter(
    (offer) => !offer.supportPeriod,
  ).length;
  const unspecifiedBillingPeriods = allOffers.filter(
    (offer) => offer.price.billingPeriod === "unspecified",
  ).length;
  for (const offer of allOffers) {
    if (offer.price.pricingMode === "custom") {
      assert.equal(
        offer.timeline,
        null,
        `${offer.id} must not invent a custom-scope timeline.`,
      );
    }
  }
  assert.equal(missingTimelines, 45, "Keep unspecified timelines explicit.");
  assert.equal(missingRevisionAllowances, 34);
  assert.equal(missingSupportPeriods, 57);
  assert.equal(unspecifiedBillingPeriods, 28);

  console.log(
    `Catalogue v${catalogueVersion}: 3 categories, 20 services, 80 core packages, 10 standalone offers.`,
  );
  console.log(
    `Source omissions preserved (no values invented): ${standaloneOffersWithoutScope.length} standalone scope, ${missingTimelines} offer timelines, ${missingRevisionAllowances} revision allowances, ${missingSupportPeriods} support periods, ${unspecifiedBillingPeriods} billing periods.`,
  );
  console.log("Catalogue structure, IDs, references and price formatting validated.");
} finally {
  await rm(temporaryDirectory, { recursive: true, force: true });
}
