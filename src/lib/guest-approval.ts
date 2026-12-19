import type { Json } from "@/lib/supabase/database.types";

export type ConsultationBusinessContextV1 = {
  answers: Record<string, string>;
  notes: string[];
  briefEdits: Record<string, string>;
  acceptedAt: string | null;
};

export type GuestApprovalPayload = {
  request_id: string;
  service_key: string;
  offer_key: string;
  offer_type: "package" | "standalone";
  contact: {
    full_name: string;
    email: string | null;
    phone: string | null;
    preferred_contact_method: "email" | "phone";
    permission_to_contact: true;
  };
  business_context_schema_version: 1;
  business_context: ConsultationBusinessContextV1;
};

export type GuestContactDetails = {
  fullName: string;
  email: string;
  phone: string;
  preferredContactMethod: "email" | "phone";
  permissionToContact: boolean;
};

export function parseConsultationBusinessContextV1(
  value: unknown,
): ConsultationBusinessContextV1 | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const context = value as Record<string, unknown>;
  const answers = context.answers;
  const notes = context.notes;
  const briefEdits = context.briefEdits;
  const acceptedAt = context.acceptedAt;
  if (
    typeof answers !== "object" ||
    answers === null ||
    Array.isArray(answers) ||
    !Object.values(answers).every((answer) => typeof answer === "string") ||
    !Array.isArray(notes) ||
    !notes.every((note): note is string => typeof note === "string") ||
    typeof briefEdits !== "object" ||
    briefEdits === null ||
    Array.isArray(briefEdits) ||
    !Object.values(briefEdits).every((edit) => typeof edit === "string") ||
    (acceptedAt !== null && typeof acceptedAt !== "string")
  ) {
    return null;
  }

  return {
    answers: answers as Record<string, string>,
    notes: [...notes],
    briefEdits: briefEdits as Record<string, string>,
    acceptedAt,
  };
}

export function createConsultationBusinessContext(
  answers: Record<string, string>,
  notes: string[],
  briefEdits: Record<string, string>,
  acceptedAt: string | null,
): Json {
  return { answers, notes, briefEdits, acceptedAt };
}

export function validateGuestContact(
  contact: GuestContactDetails,
): string | null {
  if (!contact.fullName.trim()) {
    return "Enter your full name.";
  }
  if (contact.fullName.trim().length > 200) {
    return "Your name must be 200 characters or fewer.";
  }
  const email = contact.email.trim();
  const phone = contact.phone.trim();
  if (!email && !phone) {
    return "Enter an email address or phone number.";
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid email address.";
  }
  if (phone && !/^\+?[0-9\s().-]{7,24}$/.test(phone)) {
    return "Enter a valid phone number.";
  }
  if (contact.preferredContactMethod === "email" && !email) {
    return "Add an email address or choose phone as your preferred contact method.";
  }
  if (contact.preferredContactMethod === "phone" && !phone) {
    return "Add a phone number or choose email as your preferred contact method.";
  }
  if (!contact.permissionToContact) {
    return "Give permission for WiZrd Labs to contact you about this request.";
  }
  return null;
}
