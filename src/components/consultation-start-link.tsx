"use client";

import Link from "next/link";
import { useRef, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { createConsultationHref } from "@/data/services";
import {
  createConsultationInitiationId,
  registerConsultationInitiation,
} from "@/lib/ai/wizrd-function";

type ConsultationStartLinkProps = {
  serviceId: string;
  offerId: string;
  offerName: string;
  serviceName: string;
};

export function ConsultationStartLink({
  serviceId,
  offerId,
  offerName,
  serviceName,
}: ConsultationStartLinkProps) {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  function handleStart(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    if (started.current) return;
    started.current = true;
    setError(null);

    try {
      const initiationId = createConsultationInitiationId();
      registerConsultationInitiation(initiationId, window.sessionStorage);
      router.push(
        createConsultationHref(serviceId, offerId, initiationId),
      );
    } catch {
      started.current = false;
      setError(
        "The consultation could not be started safely. Please try again.",
      );
    }
  }

  return (
    <>
      <Link
        aria-label={`Continue with ${offerName} for ${serviceName}`}
        className="portal-button portal-button--primary"
        href={createConsultationHref(serviceId, offerId)}
        onClick={handleStart}
      >
        Continue with WiZrd
        <span aria-hidden="true">→</span>
      </Link>
      {error ? (
        <p className="consultation-disclaimer" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
