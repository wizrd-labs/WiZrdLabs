import Link from "next/link";
import {
  AdminPageIntro,
  AdminPagination,
  AdminStatus,
  formatAdminDate,
} from "@/components/admin/admin-ui";
import {
  getAdminConsultations,
  parseAdminPage,
} from "@/lib/admin/data-access";
import {
  getSingleQueryValue,
  type RouteSearchParams,
} from "@/lib/route-query";

export default async function AdminConsultationsPage({
  searchParams,
}: {
  searchParams: RouteSearchParams;
}) {
  const query = await searchParams;
  const result = await getAdminConsultations(
    parseAdminPage(getSingleQueryValue(query.page)),
  );

  return (
    <div className="admin-page">
      <AdminPageIntro
        eyebrow="CONSULT / SAVED DRAFTS"
        title="Consultations"
        description={`${result.total.toLocaleString()} saved consultation drafts. Drafts remain distinct from submitted project records.`}
      />
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Service / offer</th>
              <th>State</th>
              <th>Revision</th>
              <th>Last saved</th>
              <th aria-label="Details" />
            </tr>
          </thead>
          <tbody>
            {result.rows.map((draft) => (
              <tr key={draft.id}>
                <td>
                  <strong>{draft.customerName || "Unnamed customer"}</strong>
                  <span className="admin-table__secondary">{draft.customerEmail}</span>
                </td>
                <td>
                  <strong>{draft.serviceName}</strong>
                  <span className="admin-table__secondary">{draft.offerName}</span>
                </td>
                <td><AdminStatus value={draft.state} /></td>
                <td>R{draft.revision}</td>
                <td>{formatAdminDate(draft.updatedAt || draft.savedAt)}</td>
                <td>
                  <Link
                    aria-label={`View consultation ${draft.id}`}
                    className="admin-row-link"
                    href={`/admin/consultations/${draft.id}`}
                  >
                    View <span aria-hidden="true">↗</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {result.rows.length === 0 && (
          <p className="admin-table-empty">No saved consultations yet.</p>
        )}
      </div>
      <AdminPagination
        baseHref="/admin/consultations"
        page={result.page}
        pageCount={result.pageCount}
      />
    </div>
  );
}

