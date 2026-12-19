import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import typescript from "typescript";

const source = readFileSync(
  new URL("./guest-approval.ts", import.meta.url),
  "utf8",
);
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
}).outputText;
const moduleExports = {};
vm.runInNewContext(compiled, {
  exports: moduleExports,
  require(name) {
    if (name === "@/lib/supabase/database.types") return {};
    throw new Error(`Unexpected dependency: ${name}`);
  },
});

const { parseConsultationBusinessContextV1, validateGuestContact } = moduleExports;

const validContact = {
  fullName: "Riley Example",
  email: "riley@example.com",
  phone: "",
  preferredContactMethod: "email",
  permissionToContact: true,
};

test("guest contact details require a name, reachable method, and explicit consent", () => {
  assert.equal(validateGuestContact(validContact), null);
  assert.match(
    validateGuestContact({ ...validContact, email: "", phone: "" }),
    /email address or phone number/,
  );
  assert.match(
    validateGuestContact({ ...validContact, permissionToContact: false }),
    /permission/,
  );
});

test("preferred contact method must have a matching valid detail", () => {
  assert.match(
    validateGuestContact({
      ...validContact,
      email: "",
      phone: "123456789",
      preferredContactMethod: "email",
    }),
    /choose phone/,
  );
  assert.match(
    validateGuestContact({ ...validContact, email: "not-an-email" }),
    /valid email/,
  );
});

test("saved version-one business context can be recovered without accepting malformed fields", () => {
  const saved = {
    answers: { goal: "Improve bookings" },
    notes: ["Current workflow is manual."],
    briefEdits: { goals: "Increase completed bookings." },
    acceptedAt: "2026-02-01T10:00:00.000Z",
  };
  assert.deepEqual(
    JSON.parse(JSON.stringify(parseConsultationBusinessContextV1(saved))),
    saved,
  );
  assert.equal(
    parseConsultationBusinessContextV1({
      ...saved,
      notes: [3],
    }),
    null,
  );
});
