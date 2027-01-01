import Link from "next/link";
import {
  AdminFilterForm,
  AdminPageIntro,
  AdminPagination,
  AdminStatus,
  formatAdminDate,
} from "@/components/admin/admin-ui";
import {
  getAdminProjects,
  parseAdminPage,
} from "@/lib/admin/data-access";
import {
  getSingleQueryValue,
  type RouteSearchParams,
} from "@/lib/route-query";

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: RouteSearchParams;
}) {
  const query = await searchParams;
  const status = getSingleQueryValue(query.status) ?? "";
  const result = await getAdminProjects(
    parseAdminPage(getSingleQueryValue(query.page)),
    status || null,
  );

  return (
    <div className="admin-page">
      <AdminPageIntro
        eyebrow="DELIVERY / SUBMITTED WORK"
        title="Projects"
        description={`${result.total.toLocaleString()} project records across the actual project lifecycle. Legacy consultation records are explicitly labelled.`}
        action={
          <AdminFilterForm
            action="/admin/projects"
            label="Filter projects by status"
            name="status"
            value={status}
            options={[
              { value: "", label: "All statuses" },
              { value: "consultation", label: "Legacy consultation" },
              { value: "submitted", label: "Submitted" },
              { value: "under_review", label: "Under review" },
              { value: "active", label: "Active" },
              { value: "completed", label: "Completed" },
              { value: "cancelled", label: "Cancelled" },
            ]}
          />
        }
      />
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Service / offer</th>
              <th>Status</th>
              <th>Submitted</th>
              <th aria-label="Details" />
            </tr>
          </thead>
          <tbody>
            {result.rows.map((project) => (
              <tr key={project.id}>
                <td>
                  <strong>{project.customerName || "Unnamed customer"}</strong>
                  <span className="admin-table__secondary">{project.customerEmail}</span>
                </td>
                <td>
                  <strong>{project.serviceName}</strong>
                  <span className="admin-table__secondary">{project.offerName}</span>
                </td>
                <td>
                  {project.isLegacyConsultation ? (
                    <span className="admin-legacy-label">LEGACY CONSULTATION</span>
                  ) : (
                    <AdminStatus value={project.status} />
                  )}
                </td>
                <td>{formatAdminDate(project.submittedAt)}</td>
                <td>
                  <Link
                    aria-label={`View project ${project.id}`}
                    className="admin-row-link"
                    href={`/admin/projects/${project.id}`}
                  >
                    View <span aria-hidden="true">↗</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {result.rows.length === 0 && (
          <p className="admin-table-empty">No project records yet.</p>
        )}
      </div>
      <AdminPagination
        baseHref="/admin/projects"
        page={result.page}
        pageCount={result.pageCount}
        filters={{ status }}
      />
    </div>
  );
}
