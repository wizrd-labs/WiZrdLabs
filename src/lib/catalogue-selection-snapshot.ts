import "server-only";

import type { SelectableOffer, ServiceOption } from "@/data/catalogue";
import type { Json } from "@/lib/supabase/database.types";

export function createCatalogueSelectionSnapshot(
  catalogueVersion: string,
  service: ServiceOption,
  offer: SelectableOffer,
): Json {
  return {
    catalogueVersion,
    service: {
      id: service.id,
      name: service.name,
      commercialTerms: {
        sourceText: service.commercialTerms.sourceText,
        statements: service.commercialTerms.statements.map((statement) => ({
          text: statement.text,
          tags: [...statement.tags],
        })),
      },
    },
    offer: {
      id: offer.id,
      type: offer.kind,
      name: offer.name,
      price: { ...offer.price },
      scope: offer.scope.map((statement) => ({
        text: statement.text,
        tags: [...statement.tags],
      })),
      timeline: offer.timeline,
      revisionAllowance: offer.revisionAllowance,
      supportPeriod: offer.supportPeriod,
    },
  };
}
