import {
  AdminPageIntro,
  AdminPagination,
  AdminSearchForm,
  formatAdminDate,
} from "@/components/admin/admin-ui";
import {
  getAdminCustomers,
  parseAdminPage,
} from "@/lib/admin/data-access";
import {
  getSingleQueryValue,
  type RouteSearchParams,
} from "@/lib/route-query";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: RouteSearchParams;
}) {
  const query = await searchParams;
  const page = parseAdminPage(getSingleQueryValue(query.page));
  const search = getSingleQueryValue(query.search) ?? "";
  const result = await getAdminCustomers(page, search);

  return (
    <div className="admin-page">
      <AdminPageIntro
        eyebrow="RELATIONSHIPS / CUSTOMER ACCOUNTS"
        title="Customers"
        description={`${result.total.toLocaleString()} registered accounts. Account identity is read from Supabase Auth and profiles; this phase is read-only.`}
        action={
          <AdminSearchForm
            action="/admin/customers"
            value={search}
            label="Filter customers on this page"
            placeholder="Email or display name"
          />
        }
      />
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Registered</th>
              <th>Projects</th>
              <th>Saved consultations</th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((customer) => (
              <tr key={customer.id}>
                <td>
                  <strong>{customer.displayName || "Unnamed customer"}</strong>
                  <span className="admin-table__secondary">{customer.email || "Email unavailable"}</span>
                </td>
                <td>{formatAdminDate(customer.createdAt)}</td>
                <td>{customer.projectCount}</td>
                <td>{customer.consultationCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {result.rows.length === 0 && (
          <p className="admin-table-empty">
            {search
              ? "No customers on this page match that filter."
              : "No customer accounts have been registered."}
          </p>
        )}
      </div>
      <p className="admin-table-note">
        Customer filtering applies to the currently loaded page; pagination remains based on the full Auth user list.
      </p>
      <AdminPagination
        baseHref="/admin/customers"
        page={result.page}
        pageCount={result.pageCount}
        search={search}
      />
    </div>
  );
}
