import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import typescript from "typescript";

const source = readFileSync(
  new URL("./wizrd-function.ts", import.meta.url),
  "utf8",
);
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;
const moduleExports = {};
vm.runInNewContext(compiled, {
  exports: moduleExports,
  process: { env: { NODE_ENV: "test" } },
  Response,
  TextEncoder,
  require(name) {
    if (name === "@supabase/supabase-js") return {};
    if (name === "@/lib/supabase/database.types") return {};
    throw new Error(`Unexpected dependency: ${name}`);
  },
});

test("function errors are mapped to safe customer-facing categories", async () => {
  const cases = [
    [413, { code: "request_too_large" }, "request_too_large"],
    [429, { code: "rate_limited" }, "rate_limited"],
    [503, { code: "provider_unavailable" }, "provider_unavailable"],
    [500, { code: "conversation_save_failed" }, "conversation_save_failed"],
    [500, { message: "private provider detail" }, "unexpected_server_failure"],
  ];

  for (const [status, payload, expectedCode] of cases) {
    const client = {
      functions: {
        async invoke() {
          return {
            data: null,
            error: {
              context: new Response(JSON.stringify(payload), { status }),
            },
          };
        },
      },
    };
    await assert.rejects(
      invokeWizrdFunction(client, {}, new AbortController().signal),
      (error) => error.code === expectedCode && error.status === status,
    );
  }
});

const {
  chooseWaitingMessage,
  createAIMessageId,
  createConsultationInitiationId,
  createConsultationOpeningMessage,
  createConsultationSelectionContext,
  createRelevantCatalogueContext,
  createWizrdRequestBody,
  getMessagesForAIResponseRetry,
  invokeWizrdFunction,
  isPendingConsultationInitiation,
  loadSavedConversations,
  loadSavedMessages,
  parseWizrdResponse,
  registerConsultationInitiation,
  startConsultationOnce,
} = moduleExports;

const sharedContext = {
  catalogueContext: { service: { id: "web" }, offer: { id: "launch" } },
  consultationContext: { selection: { service: "web" } },
};

test("message IDs work when crypto.randomUUID is unavailable", () => {
  const first = createAIMessageId();
  const second = createAIMessageId();

  assert.match(first, /^message-[a-z0-9-]+$/);
  assert.notEqual(first, second);
});

test("consultation initiation can be claimed only once across remounts", () => {
  const values = new Map();
  const storage = {
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
  const initiationId = createConsultationInitiationId();
  let starts = 0;

  registerConsultationInitiation(initiationId, storage);
  assert.equal(isPendingConsultationInitiation(initiationId, storage), true);
  assert.equal(
    startConsultationOnce(initiationId, storage, () => {
      starts += 1;
    }),
    true,
  );
  assert.equal(
    startConsultationOnce(initiationId, storage, () => {
      starts += 1;
    }),
    false,
  );
  assert.equal(starts, 1);
  assert.equal(isPendingConsultationInitiation(initiationId, storage), false);
  assert.throws(
    () => registerConsultationInitiation(initiationId, storage),
    /already been started/,
  );
});

test("opening message names the selected package or standalone offer", () => {
  assert.match(
    createConsultationOpeningMessage(
      "Website Development",
      "Launch Website",
      "package",
    ),
    /Launch Website package under Website Development/,
  );
  assert.match(
    createConsultationOpeningMessage(
      "Search Engine Optimisation",
      "SEO Audit",
      "standalone",
    ),
    /SEO Audit offer under Search Engine Optimisation/,
  );
});

test("retry reuses the existing customer message without appending another", () => {
  const openingMessage = {
    id: "opening",
    role: "user",
    content: createConsultationOpeningMessage(
      "Website Development",
      "Launch Website",
      "package",
    ),
  };
  const retryMessages = getMessagesForAIResponseRetry([openingMessage]);

  assert.deepEqual(
    JSON.parse(JSON.stringify(retryMessages)),
    [openingMessage],
  );
  assert.equal(getMessagesForAIResponseRetry([]), null);
});

test("a normal first-message request is small and within the byte limit", () => {
  const body = createWizrdRequestBody({
    message: "What does this package include?",
    conversationId: null,
    isSignedIn: false,
    previousMessages: [],
    ...sharedContext,
  });
  const bytes = new TextEncoder().encode(JSON.stringify(body)).byteLength;

  assert.ok(bytes < 40_000);
  assert.equal(body.history.length, 0);
});

test("guest history is capped at 15 prior messages and 20,000 characters", () => {
  const previousMessages = Array.from({ length: 20 }, (_, index) => ({
    id: String(index),
    role: index % 2 ? "assistant" : "user",
    content: `${index}: ${"x".repeat(2_000)}`,
  }));
  const body = createWizrdRequestBody({
    message: "current message",
    conversationId: "private-conversation-id",
    isSignedIn: false,
    previousMessages,
    ...sharedContext,
  });

  assert.equal(body.message, "current message");
  assert.equal(body.conversation_id, undefined);
  assert.equal(body.history.length, 9);
  assert.ok(
    JSON.stringify(body.history).length <= 20_000,
  );
  assert.match(body.history.at(-1).content, /^19:/);
  assert.ok(new TextEncoder().encode(JSON.stringify(body)).byteLength < 40_000);
});

test("signed-in requests use the persisted conversation id and omit browser history", () => {
  const body = createWizrdRequestBody({
    message: "continue",
    conversationId: "saved-conversation-id",
    isSignedIn: true,
    previousMessages: [{ id: "1", role: "user", content: "do not send" }],
    ...sharedContext,
  });

  assert.equal(body.conversation_id, "saved-conversation-id");
  assert.equal("history" in body, false);
  assert.ok(new TextEncoder().encode(JSON.stringify(body)).byteLength < 40_000);
});

test("the initial function request carries the selected service and offer details", async () => {
  const service = {
    id: "website-development",
    name: "Website Development",
    categoryId: "software",
    commercialTerms: {
      sourceText: "Approved commercial terms.",
      statements: [{ text: "Customer supplies copy.", tags: ["customer-responsibility"] }],
    },
    packages: [],
    standaloneOffers: [],
  };
  const selectedOffer = {
    kind: "package",
    id: "website-launch",
    serviceId: service.id,
    name: "Launch Website",
    price: {
      amount: 499,
      currency: "USD",
      pricingMode: "fixed",
      billingPeriod: "one-time",
    },
    scope: [{ text: "One single-page website.", tags: ["included"] }],
    timeline: "Approved timeline",
    revisionAllowance: "Two rounds",
    supportPeriod: "30 days",
  };
  service.packages = [selectedOffer, {
    ...selectedOffer,
    id: "unselected-package",
    name: "Do not send",
  }];
  const unrelatedService = {
    ...service,
    id: "unrelated-service",
    name: "Unrelated",
  };

  const context = createRelevantCatalogueContext("1", service, selectedOffer);
  const body = createWizrdRequestBody({
    message: createConsultationOpeningMessage(
      service.name,
      selectedOffer.name,
      selectedOffer.kind,
    ),
    conversationId: null,
    isSignedIn: false,
    previousMessages: [],
    catalogueContext: context,
    consultationContext: createConsultationSelectionContext(
      service,
      selectedOffer,
    ),
  });
  const serializedCatalogue = JSON.stringify(body.catalogue_context);

  assert.match(body.message, /Launch Website package under Website Development/);
  assert.equal(body.catalogue_context.offer.id, selectedOffer.id);
  assert.equal(body.catalogue_context.offer.price.amount, 499);
  assert.equal(body.catalogue_context.offer.scope[0].text, selectedOffer.scope[0].text);
  assert.equal(body.catalogue_context.service.id, service.id);
  assert.equal(body.catalogue_context.service.key, service.id);
  assert.equal(
    body.catalogue_context.service.commercial_terms.source_text,
    service.commercialTerms.sourceText,
  );
  assert.equal(body.catalogue_context.offer.key, selectedOffer.id);
  assert.equal(body.catalogue_context.offer.type, "package");
  assert.deepEqual(
    JSON.parse(JSON.stringify(body.consultation_context.selected_offer)),
    {
      service_key: service.id,
      service_name: service.name,
      offer_key: selectedOffer.id,
      offer_name: selectedOffer.name,
      offer_type: "package",
    },
  );
  assert.ok(!serializedCatalogue.includes("unselected-package"));
  assert.ok(!serializedCatalogue.includes(unrelatedService.id));
  assert.ok(serializedCatalogue.length < 12_000);
  assert.ok(JSON.stringify(body.consultation_context).length < 6_000);
  assert.ok(new TextEncoder().encode(JSON.stringify(body)).byteLength < 40_000);

  const differentPackage = {
    ...selectedOffer,
    id: "website-growth",
    name: "Growth Website",
    price: { ...selectedOffer.price, amount: 999 },
  };
  const differentPackageContext = createRelevantCatalogueContext(
    "1",
    service,
    differentPackage,
  );
  assert.equal(differentPackageContext.offer.key, "website-growth");
  assert.equal(differentPackageContext.offer.price.amount, 999);

  const standaloneService = {
    ...service,
    id: "seo",
    name: "Search Engine Optimisation",
  };
  const standaloneOffer = {
    ...selectedOffer,
    kind: "standalone",
    id: "seo-audit",
    serviceId: standaloneService.id,
  };
  const standaloneContext = createRelevantCatalogueContext(
    "1",
    standaloneService,
    standaloneOffer,
  );
  const standaloneSelection = createConsultationSelectionContext(
    standaloneService,
    standaloneOffer,
  );
  assert.equal(standaloneContext.offer.key, "seo-audit");
  assert.equal(standaloneContext.offer.type, "standalone");
  assert.equal(standaloneContext.service.key, "seo");
  assert.equal(standaloneSelection.selected_offer.offer_key, "seo-audit");
  assert.equal(standaloneSelection.selected_offer.offer_type, "standalone");

  let invocation;
  const client = {
    functions: {
      async invoke(name, options) {
        invocation = { name, body: options.body };
        return {
          data: {
            reply: "Let's review the Launch Website package.",
            conversation_id: null,
            persisted: false,
          },
          error: null,
        };
      },
    },
  };
  await invokeWizrdFunction(client, body, new AbortController().signal);
  assert.equal(invocation.name, "wizrd");
  assert.equal(invocation.body.message, body.message);
  assert.equal(
    invocation.body.consultation_context.selected_offer.offer_key,
    selectedOffer.id,
  );
  assert.equal(invocation.body.catalogue_context.offer.price.amount, 499);

  const signedInBody = createWizrdRequestBody({
    message: body.message,
    conversationId: null,
    isSignedIn: true,
    previousMessages: [{ id: "old", role: "user", content: "already saved" }],
    catalogueContext: context,
    consultationContext: createConsultationSelectionContext(
      service,
      selectedOffer,
    ),
  });
  assert.equal("history" in signedInBody, false);
  const signedInResponse = await invokeWizrdFunction(
    {
      functions: {
        async invoke(name, options) {
          assert.equal(name, "wizrd");
          assert.equal(options.body.message, body.message);
          assert.equal(options.body.catalogue_context.offer.key, selectedOffer.id);
          return {
            data: {
              reply: "Let's review the Launch Website package.",
              conversation_id: "saved-conversation-id",
              persisted: true,
            },
            error: null,
          };
        },
      },
    },
    signedInBody,
    new AbortController().signal,
  );
  assert.equal(signedInResponse.persisted, true);
  assert.equal(signedInResponse.conversationId, "saved-conversation-id");
});

test("oversized consultation context is rejected instead of truncated", () => {
  assert.throws(
    () =>
      createWizrdRequestBody({
        message: "Need help.",
        conversationId: null,
        isSignedIn: false,
        previousMessages: [],
        catalogueContext: { service: { id: "web" } },
        consultationContext: { notes: "x".repeat(6_000) },
      }),
    (error) => error.code === "request_too_large",
  );
});

test("response parsing rejects incomplete success-shaped data", () => {
  assert.deepEqual(
    JSON.parse(
      JSON.stringify(
        parseWizrdResponse({
          reply: "A useful answer.",
          conversation_id: null,
          persisted: false,
        }),
      ),
    ),
    { reply: "A useful answer.", conversationId: null, persisted: false },
  );
  assert.throws(
    () => parseWizrdResponse({ reply: "answer", persisted: true }),
    /incomplete response/,
  );
});

test("function errors are surfaced and retry can succeed without fabricated data", async () => {
  let calls = 0;
  const client = {
    functions: {
      async invoke(name, options) {
        assert.equal(name, "wizrd");
        assert.ok(options.signal instanceof AbortSignal);
        calls += 1;
        if (calls === 1) return { data: null, error: new Error("backend failed") };
        return {
          data: {
            reply: "A complete answer.",
            conversation_id: null,
            persisted: false,
          },
          error: null,
        };
      },
    },
  };
  const body = createWizrdRequestBody({
    message: "question?",
    conversationId: null,
    isSignedIn: false,
    previousMessages: [],
    ...sharedContext,
  });

  await assert.rejects(
    invokeWizrdFunction(client, body, new AbortController().signal),
    (error) => error.code === "unexpected_server_failure",
  );
  assert.equal(
    (await invokeWizrdFunction(client, body, new AbortController().signal))
      .reply,
    "A complete answer.",
  );
  assert.equal(calls, 2);
});

test("signed-in conversations and messages reload through RLS-protected reads", async () => {
  const reads = [];
  const rowsByTable = {
    ai_conversations: [
      { id: "older", title: "Older", updated_at: "2025-01-01T00:00:00Z" },
      { id: "newer", title: "Newer", updated_at: "2025-02-01T00:00:00Z" },
    ],
    ai_messages: [
      {
        id: "second",
        conversation_id: "newer",
        role: "assistant",
        content: "Answer",
        created_at: "2025-02-01T00:00:02Z",
      },
      {
        id: "first",
        conversation_id: "newer",
        role: "user",
        content: "Question",
        created_at: "2025-02-01T00:00:01Z",
      },
    ],
  };
  const client = {
    from(table) {
      reads.push(table);
      const query = {
        select() {
          return query;
        },
        limit() {
          return Promise.resolve({ data: rowsByTable[table], error: null });
        },
        eq(column, value) {
          assert.equal(column, "conversation_id");
          assert.equal(value, "newer");
          return Promise.resolve({ data: rowsByTable[table], error: null });
        },
      };
      return query;
    },
  };

  const conversations = await loadSavedConversations(client);
  const messages = await loadSavedMessages(client, "newer");

  assert.deepEqual(reads, ["ai_conversations", "ai_messages"]);
  assert.equal(conversations[0].id, "newer");
  assert.deepEqual(
    JSON.parse(JSON.stringify(messages.map(({ role, content }) => ({ role, content })))),
    [
      { role: "user", content: "Question" },
      { role: "assistant", content: "Answer" },
    ],
  );
});

test("saved-conversation read failures are surfaced", async () => {
  const client = {
    from() {
      return {
        select() {
          return {
            limit: async () => ({ data: null, error: new Error("RLS denied") }),
          };
        },
      };
    },
  };
  await assert.rejects(loadSavedConversations(client), /could not be loaded/);
});

test("waiting messages fit the message type and avoid immediate repetition", () => {
  const previous = "Great question. Give me a second.";
  assert.equal(
    chooseWaitingMessage("What should I choose?", previous, () => 0),
    "Let me look at that properly.",
  );
  assert.equal(
    chooseWaitingMessage("I need a recommendation.", null, () => 0),
    "Let's look at the options.",
  );
  assert.equal(
    chooseWaitingMessage("I run a small studio.", null, () => 0),
    "I see your point. Let me build on it.",
  );
});
