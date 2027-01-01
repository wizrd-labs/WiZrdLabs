import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AdminPageIntro,
  AdminPanel,
  AdminStatus,
  formatAdminDate,
} from "@/components/admin/admin-ui";
import { getAdminConsultation } from "@/lib/admin/data-access";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminConsultationDetailPage({
  params,
}: {
  params: Promise<{ draftId: string }>;
}) {
  const { draftId } = await params;
  if (!uuidPattern.test(draftId)) notFound();
  const draft = await getAdminConsultation(draftId);
  if (!draft) notFound();

  return (
    <div className="admin-page">
      <AdminPageIntro
        eyebrow="CONSULT / SAVED DRAFT"
        title={draft.serviceName}
        description={draft.offerName}
        action={
          <Link className="admin-button admin-button--quiet" href="/admin/consultations">
            All consultations
          </Link>
        }
      />
      <div className="admin-detail-grid">
        <AdminPanel title="Customer">
          <dl className="admin-detail-list">
            <div><dt>Name</dt><dd>{draft.customerName || "Unnamed customer"}</dd></div>
            <div><dt>Email</dt><dd>{draft.customerEmail || "Email unavailable"}</dd></div>
            <div><dt>Draft ID</dt><dd className="admin-mono">{draft.id}</dd></div>
          </dl>
        </AdminPanel>
        <AdminPanel title="Consultation state">
          <dl className="admin-detail-list">
            <div><dt>State</dt><dd><AdminStatus value={draft.state} /></dd></div>
            <div><dt>Revision</dt><dd>{draft.revision}</dd></div>
            <div><dt>Saved</dt><dd>{formatAdminDate(draft.savedAt)}</dd></div>
            <div><dt>Updated</dt><dd>{formatAdminDate(draft.updatedAt)}</dd></div>
          </dl>
        </AdminPanel>
      </div>
      <p className="admin-notice">
        Customer brief content is intentionally not exposed in this read-only overview.
      </p>
    </div>
  );
}
